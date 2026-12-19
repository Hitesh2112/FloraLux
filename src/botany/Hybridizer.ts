import * as THREE from 'three';
import { clamp, lerp } from './math';
import type { SpeciesDNA } from './types';

function lerpColorHex(hexA: string, hexB: string, t: number): string {
  const cA = new THREE.Color(hexA);
  const cB = new THREE.Color(hexB);
  cA.lerp(cB, clamp(t, 0, 1));
  return `#${cA.getHexString()}`;
}

/**
 * Smoothly blends two SpeciesDNA genomes to create a brand-new botanical hybrid.
 */
export function hybridizeDNA(a: SpeciesDNA, b: SpeciesDNA, ratio: number): SpeciesDNA {
  const t = clamp(ratio, 0, 1);
  if (t <= 0.001) return structuredClone(a);
  if (t >= 0.999) return structuredClone(b);

  return {
    id: `hybrid-${a.id}-${b.id}`,
    name: `${a.name.split(' ')[0]} × ${b.name.split(' ').slice(-1)[0]}`,
    scientificName: `${a.scientificName} × ${b.scientificName}`,
    petalLayers: Math.round(lerp(a.petalLayers, b.petalLayers, t)),
    petalsPerLayer: Math.round(lerp(a.petalsPerLayer, b.petalsPerLayer, t)),
    petalLength: lerp(a.petalLength, b.petalLength, t),
    petalWidth: lerp(a.petalWidth, b.petalWidth, t),
    petalCurl: lerp(a.petalCurl, b.petalCurl, t),
    petalSpread: lerp(a.petalSpread, b.petalSpread, t),
    petalTwist: lerp(a.petalTwist, b.petalTwist, t),
    petalTipRoundness: lerp(a.petalTipRoundness, b.petalTipRoundness, t),
    superformula: {
      m: lerp(a.superformula.m, b.superformula.m, t),
      n1: lerp(a.superformula.n1, b.superformula.n1, t),
      n2: lerp(a.superformula.n2, b.superformula.n2, t),
      n3: lerp(a.superformula.n3, b.superformula.n3, t),
      a: lerp(a.superformula.a, b.superformula.a, t),
      b: lerp(a.superformula.b, b.superformula.b, t),
    },
    phyllotaxisCount: Math.round(lerp(a.phyllotaxisCount, b.phyllotaxisCount, t)),
    phyllotaxisSpread: lerp(a.phyllotaxisSpread, b.phyllotaxisSpread, t),
    stamenHeight: lerp(a.stamenHeight, b.stamenHeight, t),
    stemHeight: lerp(a.stemHeight, b.stemHeight, t),
    stemCurve: lerp(a.stemCurve, b.stemCurve, t),
    branchCount: Math.round(lerp(a.branchCount, b.branchCount, t)),
    colors: {
      core: lerpColorHex(a.colors.core, b.colors.core, t),
      petalBase: lerpColorHex(a.colors.petalBase, b.colors.petalBase, t),
      petalTip: lerpColorHex(a.colors.petalTip, b.colors.petalTip, t),
      stem: lerpColorHex(a.colors.stem, b.colors.stem, t),
      accent: lerpColorHex(a.colors.accent, b.colors.accent, t),
    },
    particleScale: lerp(a.particleScale, b.particleScale, t),
    glowIntensity: lerp(a.glowIntensity, b.glowIntensity, t),
  };
}

export interface ShareableSeed {
  speciesA: string;
  speciesB: string;
  blend: number;
  petalLayers?: number;
  petalsPerLayer?: number;
  petalCurl?: number;
  petalSpread?: number;
  bloomProgress?: number;
  windStrength?: number;
}

export function encodeSeed(seed: ShareableSeed): string {
  const json = JSON.stringify(seed);
  return btoa(unescape(encodeURIComponent(json)));
}

export function decodeSeed(hash: string): ShareableSeed | null {
  try {
    const clean = hash.replace(/^#seed=/, '').trim();
    if (!clean) return null;
    const json = decodeURIComponent(escape(atob(clean)));
    const parsed = JSON.parse(json) as ShareableSeed;
    if (typeof parsed.speciesA !== 'string' || typeof parsed.speciesB !== 'string') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
