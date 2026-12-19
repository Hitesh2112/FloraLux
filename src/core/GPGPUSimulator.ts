import * as THREE from 'three';
import { GPUComputationRenderer, type Variable } from 'three/examples/jsm/misc/GPUComputationRenderer.js';
import type { ParticleBuffers } from '../botany/types';
import simPositionFrag from '../shaders/simPosition.frag';
import simVelocityFrag from '../shaders/simVelocity.frag';

export class GPGPUSimulator {
  public readonly texSize: number;
  public readonly count: number;

  private gpuCompute: GPUComputationRenderer;
  private posVar: Variable;
  private velVar: Variable;
  private targetPrevTex: THREE.DataTexture;
  private targetNextTex: THREE.DataTexture;
  private anchorPrevTex: THREE.DataTexture;
  private anchorNextTex: THREE.DataTexture;

  constructor(renderer: THREE.WebGLRenderer, texSize: number, initialBuffers: ParticleBuffers) {
    this.texSize = texSize;
    this.count = texSize * texSize;

    this.gpuCompute = new GPUComputationRenderer(texSize, texSize, renderer);
    if (renderer.capabilities.isWebGL2 === false) {
      this.gpuCompute.setDataType(THREE.HalfFloatType);
    }

    const dtPosition = this.gpuCompute.createTexture();
    const dtVelocity = this.gpuCompute.createTexture();
    this.targetPrevTex = this.gpuCompute.createTexture();
    this.targetNextTex = this.gpuCompute.createTexture();
    this.anchorPrevTex = this.gpuCompute.createTexture();
    this.anchorNextTex = this.gpuCompute.createTexture();

    this.fillDataTexture(dtPosition, initialBuffers);
    this.fillDataTexture(this.targetPrevTex, initialBuffers);
    this.fillDataTexture(this.targetNextTex, initialBuffers);
    this.fillAnchorTexture(this.anchorPrevTex, initialBuffers);
    this.fillAnchorTexture(this.anchorNextTex, initialBuffers);

    this.velVar = this.gpuCompute.addVariable('textureVelocity', simVelocityFrag, dtVelocity);
    this.posVar = this.gpuCompute.addVariable('texturePosition', simPositionFrag, dtPosition);

    this.gpuCompute.setVariableDependencies(this.velVar, [this.posVar, this.velVar]);
    this.gpuCompute.setVariableDependencies(this.posVar, [this.posVar, this.velVar]);

    this.velVar.material.uniforms = {
      uTargetPrev: { value: this.targetPrevTex },
      uTargetNext: { value: this.targetNextTex },
      uAnchorPrev: { value: this.anchorPrevTex },
      uAnchorNext: { value: this.anchorNextTex },
      uMorph: { value: 1.0 },
      uBloom: { value: 1.0 },
      uTime: { value: 0.0 },
      uDelta: { value: 0.016 },
      uWindStrength: { value: 0.35 },
    };

    this.posVar.material.uniforms = {
      uDelta: { value: 0.016 },
    };

    const err = this.gpuCompute.init();
    if (err !== null) {
      throw new Error(`GPGPU init failed: ${err}`);
    }
  }

  private fillDataTexture(tex: THREE.DataTexture, buffers: ParticleBuffers): void {
    const data = tex.image.data as unknown as Float32Array;
    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      const i4 = i * 4;
      data[i4] = buffers.positions[i3];
      data[i4 + 1] = buffers.positions[i3 + 1];
      data[i4 + 2] = buffers.positions[i3 + 2];
      data[i4 + 3] = buffers.roles[i] + buffers.delays[i] * 0.1;
    }
    tex.needsUpdate = true;
  }

  private fillAnchorTexture(tex: THREE.DataTexture, buffers: ParticleBuffers): void {
    const data = tex.image.data as unknown as Float32Array;
    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      const i4 = i * 4;
      data[i4] = buffers.anchors[i3];
      data[i4 + 1] = buffers.anchors[i3 + 1];
      data[i4 + 2] = buffers.anchors[i3 + 2];
      data[i4 + 3] = 1.0;
    }
    tex.needsUpdate = true;
  }

  public setTargets(prevBuffers: ParticleBuffers, nextBuffers: ParticleBuffers): void {
    this.fillDataTexture(this.targetPrevTex, prevBuffers);
    this.fillDataTexture(this.targetNextTex, nextBuffers);
    this.fillAnchorTexture(this.anchorPrevTex, prevBuffers);
    this.fillAnchorTexture(this.anchorNextTex, nextBuffers);
  }

  public step(params: {
    time: number;
    delta: number;
    morph: number;
    bloom: number;
    windStrength: number;
  }): void {
    const dt = Math.min(params.delta, 0.033);
    const vU = this.velVar.material.uniforms;
    vU.uTime.value = params.time;
    vU.uDelta.value = dt;
    vU.uMorph.value = params.morph;
    vU.uBloom.value = params.bloom;
    vU.uWindStrength.value = params.windStrength;

    this.posVar.material.uniforms.uDelta.value = dt;
    this.gpuCompute.compute();
  }

  public getPositionTexture(): THREE.Texture {
    return this.gpuCompute.getCurrentRenderTarget(this.posVar).texture;
  }

  public getVelocityTexture(): THREE.Texture {
    return this.gpuCompute.getCurrentRenderTarget(this.velVar).texture;
  }

  public dispose(): void {
    this.targetPrevTex.dispose();
    this.targetNextTex.dispose();
    this.anchorPrevTex.dispose();
    this.anchorNextTex.dispose();
    this.gpuCompute.dispose();
  }
}
