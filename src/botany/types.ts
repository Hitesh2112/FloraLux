export enum ParticleRole {
  STEM = 0,
  PETAL = 1,
  STAMEN = 2,
  DEWDROP = 3,
  POLLEN = 4,
  LEAF = 5,
  SEPAL = 6,
}

export interface SuperformulaParams {
  m: number;
  n1: number;
  n2: number;
  n3: number;
  a: number;
  b: number;
}

export interface SpeciesColors {
  core: string;
  petalBase: string;
  petalTip: string;
  stem: string;
  accent: string;
}

export interface SpeciesDNA {
  id: string;
  name: string;
  scientificName: string;
  petalLayers: number;
  petalsPerLayer: number;
  petalLength: number;
  petalWidth: number;
  petalCurl: number;
  petalSpread: number;
  petalTwist: number;
  petalTipRoundness: number; // 0.0 = pointed/lanceolate, 1.0 = broad rounded/obovate
  superformula: SuperformulaParams;
  phyllotaxisCount: number;
  phyllotaxisSpread: number;
  stamenHeight: number;
  stemHeight: number;
  stemCurve: number;
  branchCount: number;
  colors: SpeciesColors;
  particleScale: number;
  glowIntensity: number;
}

export interface ParticleBuffers {
  count: number;
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  anchors: Float32Array;
  roles: Float32Array;
  delays: Float32Array;
  sizes: Float32Array;
}

export interface SimulationParams {
  bloomProgress: number; // 0..1
  windStrength: number; // 0..2
  cursorStrength: number; // 0..2
  autoRotate: boolean;
  pointSize: number; // 0.5..2.5
  bloomGlow: number; // 0..2
}
