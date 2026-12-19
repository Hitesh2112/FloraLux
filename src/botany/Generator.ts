import * as THREE from 'three';
import {
  GOLDEN_ANGLE,
  clamp,
  createRng,
  cubicBezier,
  lerp,
  phyllotaxisPoint,
  superformula,
  type Vec3,
} from './math';
import { ParticleRole, type ParticleBuffers, type SpeciesDNA } from './types';

function hexToRgb(hex: string): [number, number, number] {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
}

function rotatePointAroundAxis(p: Vec3, axis: Vec3, angle: number): Vec3 {
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const dot = p.x * axis.x + p.y * axis.y + p.z * axis.z;
  return {
    x:
      p.x * cosA +
      (axis.y * p.z - axis.z * p.y) * sinA +
      axis.x * dot * (1 - cosA),
    y:
      p.y * cosA +
      (axis.z * p.x - axis.x * p.z) * sinA +
      axis.y * dot * (1 - cosA),
    z:
      p.z * cosA +
      (axis.x * p.y - axis.y * p.x) * sinA +
      axis.z * dot * (1 - cosA),
  };
}

/**
 * Generates dense, anatomically accurate 3D botanical particle buffers:
 * ribbed stem, petioled veined leaves, cupped calyx sepals, sculptural petals,
 * stamens/pistil, and subtle petal dewdrops (zero surrounding floating particles).
 */
export function generateBotanicalCloud(
  dna: SpeciesDNA,
  count: number,
  seed = 1337,
): ParticleBuffers {
  const rng = createRng(seed);

  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const roles = new Float32Array(count);
  const delays = new Float32Array(count);
  const sizes = new Float32Array(count);

  const cCore = hexToRgb(dna.colors.core);
  const cBase = hexToRgb(dna.colors.petalBase);
  const cTip = hexToRgb(dna.colors.petalTip);
  const cStem = hexToRgb(dna.colors.stem);
  const cAccent = hexToRgb(dna.colors.accent);
  const cLeafTip: [number, number, number] = [
    clamp(cStem[0] * 1.45 + 0.08, 0, 1),
    clamp(cStem[1] * 1.38 + 0.12, 0, 1),
    clamp(cStem[2] * 1.15 + 0.04, 0, 1),
  ];

  const isWisteria = dna.id.includes('wisteria');
  const isLotus = dna.id.includes('lotus');
  const isRose = dna.id.includes('rose');
  const isCherry = dna.id.includes('cherry');
  const isOrchid = dna.id.includes('orchid');
  const isSunflower = dna.id.includes('sunflower');

  // 100% of particles belong strictly to the flower anatomy
  const dewdropCount = Math.floor(count * 0.005);
  const stemCount = Math.floor(count * 0.12);
  const leafCount = Math.floor(count * 0.15);
  const calyxCount = Math.floor(count * 0.05);
  const stamenCount = Math.floor(count * (isSunflower ? 0.24 : 0.14));
  const petalCount = count - dewdropCount - stemCount - leafCount - calyxCount - stamenCount;

  let idx = 0;

  const writeParticle = (
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    r: number,
    g: number,
    b: number,
    role: ParticleRole,
    delay: number,
    size: number,
  ) => {
    if (idx >= count) return;
    const i3 = idx * 3;
    positions[i3] = x;
    positions[i3 + 1] = y;
    positions[i3 + 2] = z;

    const nLen = Math.hypot(nx, ny, nz) || 1;
    normals[i3] = nx / nLen;
    normals[i3 + 1] = ny / nLen;
    normals[i3 + 2] = nz / nLen;

    const j = (rng() - 0.5) * 0.036;
    colors[i3] = clamp(r + j, 0, 1.5);
    colors[i3 + 1] = clamp(g + j, 0, 1.5);
    colors[i3 + 2] = clamp(b + j, 0, 1.5);

    roles[idx] = role;
    delays[idx] = clamp(delay, 0, 0.75);
    sizes[idx] = size * dna.particleScale;
    idx++;
  };

  // Main stem Bezier spine
  const stemBaseY = -dna.stemHeight * 0.62;
  const headY = dna.stemHeight * 0.25;
  const stemP0: Vec3 = { x: 0, y: stemBaseY, z: 0 };
  const stemP1: Vec3 = {
    x: dna.stemCurve * 0.58,
    y: lerp(stemBaseY, headY, 0.35),
    z: dna.stemCurve * 0.18,
  };
  const stemP2: Vec3 = {
    x: -dna.stemCurve * 0.32,
    y: lerp(stemBaseY, headY, 0.72),
    z: -dna.stemCurve * 0.14,
  };
  const stemP3: Vec3 = { x: 0, y: headY, z: 0 };

  // Blossom anchor centers
  const anchors: { pos: Vec3; scale: number; yaw: number; pitch: number }[] = [];
  if (dna.branchCount <= 1) {
    anchors.push({ pos: stemP3, scale: 1.0, yaw: 0, pitch: 0 });
  } else if (isWisteria) {
    // Wisteria: 3 pendulous raceme columns drooping from upper arching branches
    const racemes = 3;
    const floretsPerRaceme = 10;
    for (let rIdx = 0; rIdx < racemes; rIdx++) {
      const rx = (rIdx - 1) * 1.45;
      const rz = rIdx === 1 ? 0.55 : -0.35;
      const topY = headY + (rIdx === 1 ? 0.6 : 0.2);
      for (let f = 0; f < floretsPerRaceme; f++) {
        const ft = f / (floretsPerRaceme - 1);
        anchors.push({
          pos: {
            x: rx + Math.cos(f * GOLDEN_ANGLE) * lerp(0.38, 0.08, ft),
            y: topY - ft * 3.4,
            z: rz + Math.sin(f * GOLDEN_ANGLE) * lerp(0.38, 0.08, ft),
          },
          scale: lerp(0.38, 0.14, ft),
          yaw: f * GOLDEN_ANGLE,
          pitch: 0.45,
        });
      }
    }
  } else {
    for (let b = 0; b < dna.branchCount; b++) {
      const bt = 0.44 + (b / Math.max(1, dna.branchCount - 1)) * 0.54;
      const { point } = cubicBezier(stemP0, stemP1, stemP2, stemP3, bt);
      const angle = b * GOLDEN_ANGLE;
      const reach = 1.05 + (1 - bt) * 1.2;
      anchors.push({
        pos: {
          x: point.x + Math.cos(angle) * reach,
          y: point.y + 0.35,
          z: point.z + Math.sin(angle) * reach,
        },
        scale: 0.52 + 0.24 * (1 - bt * 0.4),
        yaw: angle,
        pitch: isOrchid ? 0.45 : 0.25,
      });
    }
  }

  // 1. Ribbed Stem & Receptacle Swell
  const mainStemParticles = dna.branchCount <= 1 ? stemCount : Math.floor(stemCount * 0.58);
  for (let i = 0; i < mainStemParticles; i++) {
    const t = rng();
    const { point } = cubicBezier(stemP0, stemP1, stemP2, stemP3, t);
    const angle = rng() * Math.PI * 2;
    const ridge = 1.0 + 0.055 * Math.sin(angle * 7.0 + t * 4.0);
    const receptacleSwell = t > 0.94 && dna.branchCount <= 1 ? (t - 0.94) * 2.2 : 0;
    const rad =
      (lerp(0.145, 0.085, t) + receptacleSwell) *
      Math.sqrt(rng() * 0.35 + 0.65) *
      ridge;
    const shade = 0.8 + 0.22 * Math.sin(angle) + 0.06 * Math.sin(angle * 7.0);

    writeParticle(
      point.x + Math.cos(angle) * rad,
      point.y,
      point.z + Math.sin(angle) * rad,
      Math.cos(angle),
      0.15,
      Math.sin(angle),
      lerp(cStem[0], cLeafTip[0], t * 0.4) * shade,
      lerp(cStem[1], cLeafTip[1], t * 0.4) * shade,
      lerp(cStem[2], cLeafTip[2], t * 0.4) * shade,
      ParticleRole.STEM,
      t * 0.35,
      0.78 + rng() * 0.32,
    );
  }

  const twigParticles = stemCount - mainStemParticles;
  for (let i = 0; i < twigParticles; i++) {
    const anchor = anchors[i % anchors.length];
    const origin = isWisteria
      ? { x: anchor.pos.x * 0.85, y: headY + 0.6, z: anchor.pos.z * 0.85 }
      : cubicBezier(
          stemP0,
          stemP1,
          stemP2,
          stemP3,
          0.44 + ((i % anchors.length) / Math.max(1, anchors.length - 1)) * 0.54,
        ).point;
    const t = rng();
    const px = lerp(origin.x, anchor.pos.x, t);
    const py = lerp(origin.y, anchor.pos.y, t) + (isWisteria ? 0 : Math.sin(t * Math.PI) * 0.22);
    const pz = lerp(origin.z, anchor.pos.z, t);
    const phi = rng() * Math.PI * 2;
    const r = 0.042 * Math.sqrt(rng() * 0.4 + 0.6);

    writeParticle(
      px + Math.cos(phi) * r,
      py,
      pz + Math.sin(phi) * r,
      Math.cos(phi),
      0.3,
      Math.sin(phi),
      cStem[0] * 0.9,
      cStem[1] * 0.9,
      cStem[2] * 0.9,
      ParticleRole.STEM,
      0.2 + t * 0.2,
      0.72 + rng() * 0.3,
    );
  }

  // 2. Botanical Petioled Leaves (or Floating Lily Pad for Sacred Lotus)
  if (isLotus) {
    for (let i = 0; i < leafCount; i++) {
      const ang = rng() * Math.PI * 2;
      if (Math.abs(ang - 0.5) < 0.18) continue;
      const rad = Math.sqrt(rng()) * 2.5;
      const colT = rad < 0.4 ? 0.85 : 0.2;
      writeParticle(
        Math.cos(ang) * rad,
        stemBaseY * 0.62 + Math.sin(rad * 2.5) * 0.06,
        Math.sin(ang) * rad,
        0,
        1,
        0,
        lerp(cStem[0], cLeafTip[0], colT),
        lerp(cStem[1], cLeafTip[1], colT),
        lerp(cStem[2], cLeafTip[2], colT),
        ParticleRole.STEM,
        0.15 + (rad / 2.5) * 0.22,
        0.82 + rng() * 0.32,
      );
    }
  } else {
    const numLeaves = 3;
    const perLeaf = Math.floor(leafCount / numLeaves);
    for (let l = 0; l < numLeaves; l++) {
      const lt = 0.28 + l * 0.19;
      const { point: leafOrigin } = cubicBezier(stemP0, stemP1, stemP2, stemP3, lt);
      const yaw = l * GOLDEN_ANGLE + 0.85;
      const dirX = Math.cos(yaw);
      const dirZ = Math.sin(yaw);
      const sideX = -dirZ;
      const sideZ = dirX;
      const leafLen = 2.1 - l * 0.22;
      const leafWid = 0.68 - l * 0.06;

      for (let i = 0; i < perLeaf; i++) {
        const t = Math.pow(rng(), 0.82);

        if (t < 0.12) {
          const pt = t / 0.12;
          const petioleR = lerp(0.042, 0.028, pt);
          const ang = rng() * Math.PI * 2;
          const px = leafOrigin.x + dirX * (t * leafLen) + sideX * Math.cos(ang) * petioleR;
          const py = leafOrigin.y + t * 0.35 + Math.sin(ang) * petioleR;
          const pz = leafOrigin.z + dirZ * (t * leafLen) + sideZ * Math.cos(ang) * petioleR;

          writeParticle(
            px,
            py,
            pz,
            dirX * 0.2,
            0.9,
            dirZ * 0.2,
            cStem[0] * 0.92,
            cStem[1] * 0.92,
            cStem[2] * 0.92,
            ParticleRole.STEM,
            0.25 + t * 0.2,
            0.76,
          );
          continue;
        }

        const bladeT = (t - 0.12) / 0.88;
        let s = rng() * 2 - 1;
        if (rng() < 0.28) s = Math.sign(s) * Math.pow(Math.abs(s), 0.45);

        const serration = 1.0 + 0.055 * Math.sin(bladeT * 30.0);
        const wProfile =
          Math.sin(Math.pow(bladeT, 0.72) * Math.PI) *
          Math.pow(1 - bladeT * 0.35, 0.5) *
          serration;
        const lateral = s * leafWid * wProfile;

        const arch =
          0.12 * leafLen * 0.28 +
          Math.sin(bladeT * Math.PI * 0.78) * leafLen * 0.26 -
          bladeT * bladeT * 0.52;
        const isMidrib = Math.abs(s) < 0.048;
        const latVein =
          Math.pow(Math.max(0, Math.sin((bladeT - Math.abs(s) * 0.32) * 32.0)), 6.0) *
          (1.0 - Math.abs(s) * 0.4);
        const vFold = isMidrib
          ? -0.022 * leafWid
          : Math.abs(s) * leafWid * 0.18 * wProfile + latVein * 0.016 * leafWid;

        const px = leafOrigin.x + dirX * (t * leafLen) + sideX * lateral;
        const py = leafOrigin.y + arch + vFold;
        const pz = leafOrigin.z + dirZ * (t * leafLen) + sideZ * lateral;

        const colT = clamp(bladeT * 0.75 + (isMidrib ? 0.28 : latVein * 0.18), 0, 1);
        writeParticle(
          px,
          py,
          pz,
          dirX * 0.3 + sideX * s * 0.25,
          0.88,
          dirZ * 0.3 + sideZ * s * 0.25,
          lerp(cStem[0], cLeafTip[0], colT),
          lerp(cStem[1], cLeafTip[1], colT),
          lerp(cStem[2], cLeafTip[2], colT),
          ParticleRole.STEM,
          0.28 + bladeT * 0.25,
          isMidrib ? 1.05 : 0.72 + rng() * 0.34,
        );
      }
    }
  }

  // 3. Boat-Shaped Calyx / Sepals cupping the receptacle
  for (let i = 0; i < calyxCount; i++) {
    const anchor = anchors[i % anchors.length];
    const sIdx = i % 5;
    const ang = (sIdx / 5) * Math.PI * 2 + anchor.yaw + 0.3;
    const t = Math.pow(rng(), 0.85);
    let s = rng() * 2 - 1;
    if (rng() < 0.25) s = Math.sign(s) * Math.pow(Math.abs(s), 0.5);

    const w = Math.sin(Math.pow(t, 0.55) * Math.PI) * (1 - t * 0.45) * 0.22 * anchor.scale;
    const radial = (0.1 + t * 0.72) * anchor.scale;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);

    const cupY =
      (Math.sin(t * Math.PI * 0.65) * 0.18 - t * t * 0.22) * anchor.scale +
      (1 - s * s) * 0.04 * anchor.scale;

    const px = anchor.pos.x + cosA * radial - sinA * (s * w);
    const py = anchor.pos.y - 0.08 * anchor.scale + cupY;
    const pz = anchor.pos.z + sinA * radial + cosA * (s * w);

    writeParticle(
      px,
      py,
      pz,
      cosA * 0.55,
      -0.35,
      sinA * 0.55,
      lerp(cStem[0], cLeafTip[0], t * 0.75),
      lerp(cStem[1], cLeafTip[1], t * 0.75),
      lerp(cStem[2], cLeafTip[2], t * 0.75),
      ParticleRole.STEM,
      0.35 + t * 0.15,
      0.8 + rng() * 0.3,
    );
  }

  // 4. Stamens / Phyllotaxis Core
  for (let i = 0; i < stamenCount; i++) {
    const anchor = anchors[i % anchors.length];
    const slot = Math.floor(i / anchors.length);

    if (dna.phyllotaxisCount >= 80) {
      const ptIdx = slot % dna.phyllotaxisCount;
      const base = phyllotaxisPoint(
        ptIdx,
        dna.phyllotaxisCount,
        dna.phyllotaxisSpread * anchor.scale,
        dna.stamenHeight * anchor.scale,
      );
      const jitterR = 0.05 * anchor.scale;
      const radialMix = Math.sqrt(ptIdx / dna.phyllotaxisCount);
      // Golden pollen halo around outer 22% of Sunflower seed disk
      const isPollenHalo = isSunflower && radialMix > 0.78;
      const col = isPollenHalo ? cAccent : lerpRgb(cCore, cAccent, radialMix * 0.45);
      writeParticle(
        anchor.pos.x + base.x + (rng() - 0.5) * jitterR,
        anchor.pos.y + base.y + (rng() - 0.5) * jitterR,
        anchor.pos.z + base.z + (rng() - 0.5) * jitterR,
        base.x,
        1.0,
        base.z,
        col[0],
        col[1],
        col[2],
        ParticleRole.STAMEN,
        0.15 + radialMix * 0.2,
        isPollenHalo ? 1.15 : 0.9 + rng() * 0.35,
      );
    } else {
      const filamentCount = Math.max(1, dna.phyllotaxisCount);
      const filamentIndex = slot % (filamentCount + 1);
      const isPistil = filamentIndex === filamentCount;
      const angle =
        (filamentIndex / filamentCount) * Math.PI * 2 + anchor.yaw + 0.3;
      const t = rng();
      const arch = isPistil
        ? Math.sin(t * Math.PI * 0.35) * 0.1 * anchor.scale
        : Math.sin(t * Math.PI * 0.65) * dna.phyllotaxisSpread * anchor.scale;
      const h = t * dna.stamenHeight * (isPistil ? 1.18 : 1.0) * anchor.scale;
      const isAnther = !isPistil && t > 0.87;
      const isStigma = isPistil && t > 0.91;
      const thickness = (isAnther ? 0.085 : isStigma ? 0.06 : 0.018) * anchor.scale;

      const lx = Math.cos(angle) * arch + (rng() - 0.5) * thickness;
      const ly = h + (rng() - 0.5) * thickness;
      const lz = Math.sin(angle) * arch + (rng() - 0.5) * thickness;

      const col = isAnther ? cAccent : isStigma ? cTip : cCore;
      writeParticle(
        anchor.pos.x + lx,
        anchor.pos.y + ly,
        anchor.pos.z + lz,
        Math.cos(angle),
        0.6,
        Math.sin(angle),
        col[0] * (isAnther ? 1.18 : 0.95),
        col[1] * (isAnther ? 1.18 : 0.95),
        col[2] * (isAnther ? 1.18 : 0.95),
        ParticleRole.STAMEN,
        0.15 + t * 0.2,
        isAnther ? 1.25 : 0.78,
      );
    }
  }

  // 5. High-Definition Sculptural Petals
  const totalPetals = dna.petalLayers * dna.petalsPerLayer;
  for (let i = 0; i < petalCount + dewdropCount; i++) {
    const isDewdrop = i >= petalCount;
    const anchor = anchors[i % anchors.length];
    const petalGlobalIdx = Math.floor(i / anchors.length) % Math.max(1, totalPetals);
    const layer = Math.floor(petalGlobalIdx / Math.max(1, dna.petalsPerLayer));
    const petalInLayer = petalGlobalIdx % Math.max(1, dna.petalsPerLayer);
    const layerT = dna.petalLayers > 1 ? layer / (dna.petalLayers - 1) : 0.5;

    // Rose uses golden-angle spiral packing for natural imbricated bud-to-outer-petal flow
    let baseAzimuth =
      isRose
        ? petalGlobalIdx * GOLDEN_ANGLE
        : (petalInLayer / Math.max(1, dna.petalsPerLayer)) * Math.PI * 2 +
          layer * GOLDEN_ANGLE * 0.5 +
          anchor.yaw;

    // Orchid bilateral symmetry: 2 broad lateral wings + dorsal + 2 lower sepals
    let orchidScale = 1.0;
    if (isOrchid) {
      const orchidAngles = [Math.PI * 0.5, 0.22, Math.PI - 0.22, -Math.PI * 0.32, -Math.PI * 0.68];
      const slot = petalInLayer % 5;
      baseAzimuth = orchidAngles[slot] + anchor.yaw;
      orchidScale = slot === 1 || slot === 2 ? 1.15 : 0.85;
    }

    const u = Math.pow(rng(), 0.76);
    let v = rng() * 2 - 1;
    if (rng() < 0.28) {
      v = Math.sign(v) * Math.pow(Math.abs(v), 0.44);
    }

    // Cherry Blossom V-notch at petal tip
    const notch = isCherry ? Math.exp(-v * v * 20) * 0.14 : 0;
    const uEffective = u * (1.0 - notch);

    const sfAngle = uEffective * Math.PI;
    const sfMod = 0.7 + 0.3 * superformula(sfAngle, dna.superformula);
    const pointedTaper = Math.pow(Math.sin(Math.pow(uEffective, 0.72) * Math.PI), 0.85);
    const tipCap =
      uEffective > 0.58
        ? Math.sqrt(Math.max(0, 1 - Math.pow((uEffective - 0.58) / 0.42, 2.2)))
        : 1.0;
    const roundedTaper =
      Math.pow(Math.sin(Math.min(1, uEffective / 0.88) * Math.PI * 0.5), 0.58) * tipCap;
    const widthProfile = lerp(pointedTaper, roundedTaper, dna.petalTipRoundness) * sfMod;

    const length = dna.petalLength * anchor.scale * orchidScale * lerp(isRose ? 0.55 : 0.74, 1.12, layerT);
    const width = dna.petalWidth * anchor.scale * orchidScale * lerp(isRose ? 0.55 : 0.8, 1.08, layerT);

    const ruffle = Math.pow(Math.abs(v), 2.0) * Math.sin(u * 24.0) * 0.042 * anchor.scale;
    const midrib = Math.exp(-v * v * 18.0) * 0.055 * anchor.scale * (1 - u * 0.5);
    const fineVein = Math.pow(Math.abs(Math.sin(v * 16.0)), 6.0) * 0.014 * anchor.scale * u;

    const spreadAngle = dna.petalSpread * lerp(isRose ? 0.25 : 0.48, 1.15, layerT) + anchor.pitch * 0.3;
    const roseLipReflex =
      dna.petalTipRoundness > 0.85 && dna.petalCurl > 0.4 && u > 0.76
        ? -Math.pow((u - 0.76) / 0.24, 2.0) * 0.35 * length * layerT
        : 0;
    const curl = dna.petalCurl * u * u * length * 0.62 + roseLipReflex;

    const baseOffset = isRose ? layerT * 0.35 : isSunflower ? dna.phyllotaxisSpread * 0.82 : 0;
    const radialDist =
      baseOffset +
      Math.sin(spreadAngle) * (uEffective * length) +
      (dna.petalCurl < 0 ? curl * 0.26 : -curl * 0.22);
    const localY =
      Math.cos(spreadAngle) * (uEffective * length) + curl + ruffle + midrib + fineVein;
    const lateral = v * width * 0.5 * widthProfile;
    const cupDepth =
      (1 - v * v) * dna.petalCurl * 0.26 * widthProfile -
      Math.abs(v) * 0.055 * anchor.scale;

    const twistAngle = dna.petalTwist * u * (layer % 2 === 0 ? 1 : -1);
    const twistedLateral = lateral * Math.cos(twistAngle) - cupDepth * Math.sin(twistAngle);
    const twistedCup = lateral * Math.sin(twistAngle) + cupDepth * Math.cos(twistAngle);

    const cosAz = Math.cos(baseAzimuth);
    const sinAz = Math.sin(baseAzimuth);

    let px = radialDist * cosAz - twistedLateral * sinAz;
    let py = localY + twistedCup;
    let pz = radialDist * sinAz + twistedLateral * cosAz;

    if (anchor.pitch !== 0) {
      const tilted = rotatePointAroundAxis(
        { x: px, y: py, z: pz },
        { x: -sinAz, y: 0, z: cosAz },
        anchor.pitch * 0.35,
      );
      px = tilted.x;
      py = tilted.y;
      pz = tilted.z;
    }

    const nx = cosAz * 0.55 + -sinAz * v * 0.45;
    const ny = 0.72;
    const nz = sinAz * 0.55 + cosAz * v * 0.45;

    const petalDelay = (1 - layerT) * 0.32 + u * 0.24;

    if (isDewdrop) {
      writeParticle(
        anchor.pos.x + px,
        anchor.pos.y + py + 0.035,
        anchor.pos.z + pz,
        nx,
        1.0,
        nz,
        0.95,
        1.0,
        1.15,
        ParticleRole.DEWDROP,
        petalDelay,
        1.4 + rng() * 0.65,
      );
    } else {
      const edgeFactor = Math.pow(Math.abs(v), 2.2);
      const colorT = clamp(u * 0.85 + edgeFactor * 0.35, 0, 1);
      let r = lerp(cBase[0], cTip[0], colorT);
      let g = lerp(cBase[1], cTip[1], colorT);
      let b = lerp(cBase[2], cTip[2], colorT);

      if (u > 0.16 && u < 0.62 && Math.abs(v) < 0.55 && rng() < 0.07) {
        r *= 0.45;
        g *= 0.25;
        b *= 0.35;
      }

      const edgeSizeBoost =
        (edgeFactor > 0.85 || u > 0.93) && rng() < 0.14 ? 1.25 : 0.75 + rng() * 0.42;

      writeParticle(
        anchor.pos.x + px,
        anchor.pos.y + py,
        anchor.pos.z + pz,
        nx,
        ny,
        nz,
        r,
        g,
        b,
        ParticleRole.PETAL,
        petalDelay,
        edgeSizeBoost,
      );
    }
  }

  return {
    count,
    positions,
    normals,
    colors,
    roles,
    delays,
    sizes,
  };
}

function lerpRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}
