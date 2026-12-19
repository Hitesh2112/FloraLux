import type { SuperformulaParams } from './types';

export const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5)); // ~2.399963 rad (137.508 deg)

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/**
 * Deterministic PRNG (Mulberry32) so every species/seed generates reproducible geometry.
 */
export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Vogel's phyllotaxis model: returns (x, y, z) on a dome/disk using the golden angle.
 */
export function phyllotaxisPoint(
  index: number,
  total: number,
  spread: number,
  domeHeight: number,
): Vec3 {
  const safeTotal = Math.max(1, total);
  const t = index / safeTotal;
  const radius = spread * Math.sqrt(t);
  const theta = index * GOLDEN_ANGLE;
  const y = domeHeight * (1 - t * 0.85);
  return {
    x: radius * Math.cos(theta),
    y,
    z: radius * Math.sin(theta),
  };
}

/**
 * Gielis Superformula: computes radial modulation for organic petal/leaf silhouettes.
 */
export function superformula(theta: number, params: SuperformulaParams): number {
  const { m, n1, n2, n3, a, b } = params;
  const safeA = Math.abs(a) < 1e-4 ? 1e-4 : a;
  const safeB = Math.abs(b) < 1e-4 ? 1e-4 : b;
  const safeN1 = Math.abs(n1) < 1e-4 ? 1e-4 : n1;

  const angle = (m * theta) * 0.25;
  const term1 = Math.pow(Math.abs(Math.cos(angle) / safeA), n2);
  const term2 = Math.pow(Math.abs(Math.sin(angle) / safeB), n3);
  const sum = term1 + term2;

  if (sum < 1e-8) return 0;
  const r = Math.pow(sum, -1 / safeN1);
  return Number.isFinite(r) ? Math.min(r, 3.0) : 1.0;
}

/**
 * Evaluates a 3D cubic Bezier curve and its normalized tangent at parameter t in [0, 1].
 */
export function cubicBezier(
  p0: Vec3,
  p1: Vec3,
  p2: Vec3,
  p3: Vec3,
  t: number,
): { point: Vec3; tangent: Vec3 } {
  const u = 1 - t;
  const uu = u * u;
  const tt = t * t;
  const uuu = uu * u;
  const ttt = tt * t;

  const point: Vec3 = {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
    z: uuu * p0.z + 3 * uu * t * p1.z + 3 * u * tt * p2.z + ttt * p3.z,
  };

  // Derivative B'(t)
  const dx =
    3 * uu * (p1.x - p0.x) +
    6 * u * t * (p2.x - p1.x) +
    3 * tt * (p3.x - p2.x);
  const dy =
    3 * uu * (p1.y - p0.y) +
    6 * u * t * (p2.y - p1.y) +
    3 * tt * (p3.y - p2.y);
  const dz =
    3 * uu * (p1.z - p0.z) +
    6 * u * t * (p2.z - p1.z) +
    3 * tt * (p3.z - p2.z);

  const len = Math.hypot(dx, dy, dz) || 1;
  return {
    point,
    tangent: { x: dx / len, y: dy / len, z: dz / len },
  };
}

/**
 * Simple L-System string expander for branching stems and racemes.
 */
export function expandLSystem(
  axiom: string,
  rules: Record<string, string>,
  iterations: number,
): string {
  let current = axiom;
  for (let i = 0; i < iterations; i++) {
    let next = '';
    for (let j = 0; j < current.length; j++) {
      const ch = current[j];
      next += rules[ch] ?? ch;
    }
    current = next;
  }
  return current;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
}
