import * as THREE from 'three';
import { Soundscape } from './audio/Soundscape';
import { generateBotanicalCloud } from './botany/Generator';
import { decodeSeed, encodeSeed, hybridizeDNA } from './botany/Hybridizer';
import { SPECIES_LIST, getSpeciesById } from './botany/species';
import type { ParticleBuffers, SimulationParams, SpeciesDNA } from './botany/types';
import { Engine } from './core/Engine';
import { GPGPUSimulator } from './core/GPGPUSimulator';
import { PostProcessing } from './core/PostProcessing';
import particleFrag from './shaders/particle.frag';
import particleVert from './shaders/particle.vert';
import { copyShareUrl, exportCanvasPng } from './ui/export';
import { StudioHud } from './ui/hud';

function chooseTextureSize(): number {
  const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || window.innerWidth < 768;
  return isMobile ? 320 : 512; // 102,400 on mobile, 262,144 on desktop
}

function buildPointsGeometry(texSize: number, initial: ParticleBuffers): THREE.BufferGeometry {
  const count = texSize * texSize;
  const geometry = new THREE.BufferGeometry();

  const dummyPos = new Float32Array(count * 3);
  const refUvs = new Float32Array(count * 2);

  for (let y = 0; y < texSize; y++) {
    for (let x = 0; x < texSize; x++) {
      const i = y * texSize + x;
      refUvs[i * 2] = (x + 0.5) / texSize;
      refUvs[i * 2 + 1] = (y + 0.5) / texSize;
    }
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(dummyPos, 3));
  geometry.setAttribute('aRefUv', new THREE.BufferAttribute(refUvs, 2));
  geometry.setAttribute('aColorPrev', new THREE.BufferAttribute(new Float32Array(initial.colors), 3));
  geometry.setAttribute('aColorNext', new THREE.BufferAttribute(new Float32Array(initial.colors), 3));
  geometry.setAttribute('aNormalPrev', new THREE.BufferAttribute(new Float32Array(initial.normals), 3));
  geometry.setAttribute('aNormalNext', new THREE.BufferAttribute(new Float32Array(initial.normals), 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(initial.sizes), 1));
  geometry.setAttribute('aRole', new THREE.BufferAttribute(new Float32Array(initial.roles), 1));
  geometry.setAttribute('aDelay', new THREE.BufferAttribute(new Float32Array(initial.delays), 1));

  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 50);
  return geometry;
}

function bootstrap(): void {
  const container = document.getElementById('canvas-container')!;
  const hudRoot = document.getElementById('hud-root')!;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const texSize = chooseTextureSize();
  const count = texSize * texSize;

  const seed = decodeSeed(window.location.hash);
  let parentA = seed ? getSpeciesById(seed.speciesA) : SPECIES_LIST[0];
  let parentB = seed ? getSpeciesById(seed.speciesB) : SPECIES_LIST[1];
  let blendRatio = seed?.blend ?? 0;

  let currentDna: SpeciesDNA = hybridizeDNA(parentA, parentB, blendRatio);
  if (seed?.petalLayers !== undefined) currentDna.petalLayers = seed.petalLayers;
  if (seed?.petalsPerLayer !== undefined) currentDna.petalsPerLayer = seed.petalsPerLayer;
  if (seed?.petalCurl !== undefined) currentDna.petalCurl = seed.petalCurl;
  if (seed?.petalSpread !== undefined) currentDna.petalSpread = seed.petalSpread;

  const simParams: SimulationParams = {
    bloomProgress: seed?.bloomProgress ?? 1.0,
    windStrength: seed?.windStrength ?? (prefersReducedMotion ? 0.08 : 0.35),
    cursorStrength: 0.0,
    autoRotate: !prefersReducedMotion,
    pointSize: 1.0,
    bloomGlow: 1.0,
  };

  const engine = new Engine(container);
  engine.controls.autoRotate = simParams.autoRotate;

  const post = new PostProcessing(
    engine.renderer,
    engine.scene,
    engine.camera,
    container.clientWidth,
    container.clientHeight,
  );
  engine.onResize((w, h, pr) => {
    post.setSize(w, h, pr);
    material.uniforms.uPixelRatio.value = pr;
  });

  let prevBuffers = generateBotanicalCloud(currentDna, count);
  let nextBuffers = prevBuffers;

  const gpgpu = new GPGPUSimulator(engine.renderer, texSize, prevBuffers);
  const geometry = buildPointsGeometry(texSize, prevBuffers);

  const material = new THREE.ShaderMaterial({
    vertexShader: particleVert,
    fragmentShader: particleFrag,
    transparent: true,
    depthWrite: true,
    depthTest: true,
    blending: THREE.NormalBlending,
    uniforms: {
      uTexPosition: { value: gpgpu.getPositionTexture() },
      uTexVelocity: { value: gpgpu.getVelocityTexture() },
      uMorph: { value: 1.0 },
      uBloom: { value: simParams.bloomProgress },
      uPointSize: { value: simParams.pointSize },
      uPixelRatio: { value: engine.pixelRatio },
      uLightDir: { value: new THREE.Vector3(0.55, 0.85, 0.65) },
      uGlowIntensity: { value: currentDna.glowIntensity * simParams.bloomGlow },
    },
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  engine.scene.add(points);

  const soundscape = new Soundscape();
  let morphProgress = 1.0;

  const transitionToDna = (newDna: SpeciesDNA, instant = false) => {
    currentDna = newDna;
    prevBuffers = nextBuffers;
    nextBuffers = generateBotanicalCloud(newDna, count);
    gpgpu.setTargets(prevBuffers, nextBuffers);

    const colorPrevAttr = geometry.getAttribute('aColorPrev') as THREE.BufferAttribute;
    const colorNextAttr = geometry.getAttribute('aColorNext') as THREE.BufferAttribute;
    const normPrevAttr = geometry.getAttribute('aNormalPrev') as THREE.BufferAttribute;
    const normNextAttr = geometry.getAttribute('aNormalNext') as THREE.BufferAttribute;
    const sizeAttr = geometry.getAttribute('aSize') as THREE.BufferAttribute;
    const roleAttr = geometry.getAttribute('aRole') as THREE.BufferAttribute;
    const delayAttr = geometry.getAttribute('aDelay') as THREE.BufferAttribute;

    (colorPrevAttr.array as Float32Array).set(prevBuffers.colors);
    (colorNextAttr.array as Float32Array).set(nextBuffers.colors);
    (normPrevAttr.array as Float32Array).set(prevBuffers.normals);
    (normNextAttr.array as Float32Array).set(nextBuffers.normals);
    (sizeAttr.array as Float32Array).set(nextBuffers.sizes);
    (roleAttr.array as Float32Array).set(nextBuffers.roles);
    (delayAttr.array as Float32Array).set(nextBuffers.delays);

    colorPrevAttr.needsUpdate = true;
    colorNextAttr.needsUpdate = true;
    normPrevAttr.needsUpdate = true;
    normNextAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
    roleAttr.needsUpdate = true;
    delayAttr.needsUpdate = true;

    morphProgress = instant ? 1.0 : 0.0;
    material.uniforms.uGlowIntensity.value = newDna.glowIntensity * simParams.bloomGlow;
    hud.updateSpeciesDisplay(newDna, count);
    soundscape.playChime(0.5);
  };

  const hud = new StudioHud(hudRoot, currentDna, simParams, count, {
    onSelectSpecies: (id) => {
      parentA = getSpeciesById(id);
      parentB = parentA;
      blendRatio = 0;
      transitionToDna(parentA, false);
    },
    onHybridChange: (idA, idB, blend) => {
      parentA = getSpeciesById(idA);
      parentB = getSpeciesById(idB);
      blendRatio = blend;
      transitionToDna(hybridizeDNA(parentA, parentB, blendRatio), true);
    },
    onDnaParamChange: (patch) => {
      transitionToDna({ ...currentDna, ...patch }, true);
    },
    onResetDna: () => {
      blendRatio = 0;
      transitionToDna(structuredClone(parentA), true);
    },
    onSimParamChange: (patch) => {
      Object.assign(simParams, patch);
      engine.controls.autoRotate = simParams.autoRotate;
      material.uniforms.uBloom.value = simParams.bloomProgress;
      material.uniforms.uPointSize.value = simParams.pointSize;
      material.uniforms.uGlowIntensity.value = currentDna.glowIntensity * simParams.bloomGlow;
      post.bloomPass.strength = 0.10 + simParams.bloomGlow * 0.14;
      soundscape.updateWind(simParams.windStrength);
    },
    onCameraPreset: (preset) => engine.setCameraPreset(preset),
    onToggleAudio: () => soundscape.toggle(),
    onExportPng: () => {
      post.render();
      exportCanvasPng(engine.renderer.domElement, `floralux-${currentDna.id}`);
    },
    onCopySeed: () => {
      const encoded = encodeSeed({
        speciesA: parentA.id,
        speciesB: parentB.id,
        blend: blendRatio,
        petalLayers: currentDna.petalLayers,
        petalsPerLayer: currentDna.petalsPerLayer,
        petalCurl: currentDna.petalCurl,
        petalSpread: currentDna.petalSpread,
        bloomProgress: simParams.bloomProgress,
        windStrength: simParams.windStrength,
      });
      return copyShareUrl(encoded);
    },
  });

  const clock = new THREE.Clock();
  const animate = () => {
    requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    if (morphProgress < 1.0) {
      morphProgress = Math.min(1.0, morphProgress + delta * 0.55);
    }

    gpgpu.step({
      time: elapsed,
      delta,
      morph: morphProgress,
      bloom: simParams.bloomProgress,
      windStrength: simParams.windStrength,
    });

    material.uniforms.uTexPosition.value = gpgpu.getPositionTexture();
    material.uniforms.uTexVelocity.value = gpgpu.getVelocityTexture();
    material.uniforms.uMorph.value = morphProgress;

    engine.update(delta);
    post.render();
  };

  animate();
}

bootstrap();
