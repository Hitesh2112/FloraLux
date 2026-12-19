import { describe, expect, it } from 'vitest';
import {
  GOLDEN_ANGLE,
  cubicBezier,
  expandLSystem,
  phyllotaxisPoint,
  superformula,
} from '../src/botany/math';

describe('Botanical Math', () => {
  it('computes Vogel phyllotaxis points within expected spread', () => {
    const p0 = phyllotaxisPoint(0, 100, 2.0, 1.0);
    expect(p0.x).toBeCloseTo(0, 5);
    expect(p0.z).toBeCloseTo(0, 5);
    expect(p0.y).toBeCloseTo(1.0, 5);

    const p99 = phyllotaxisPoint(99, 100, 2.0, 1.0);
    const r = Math.hypot(p99.x, p99.z);
    expect(r).toBeLessThanOrEqual(2.0);
    expect(r).toBeGreaterThan(1.9);
    expect(GOLDEN_ANGLE).toBeCloseTo(2.399963, 5);
  });

  it('evaluates Gielis superformula safely without NaN', () => {
    const r = superformula(Math.PI * 0.25, {
      m: 5,
      n1: 1.5,
      n2: 1.2,
      n3: 1.2,
      a: 1,
      b: 1,
    });
    expect(Number.isFinite(r)).toBe(true);
    expect(r).toBeGreaterThan(0);

    // Guard against zero denominators
    const guarded = superformula(0, { m: 2, n1: 0, n2: 1, n3: 1, a: 0, b: 0 });
    expect(Number.isFinite(guarded)).toBe(true);
  });

  it('evaluates cubic Bezier endpoints and normalized tangent', () => {
    const p0 = { x: 0, y: 0, z: 0 };
    const p1 = { x: 0, y: 1, z: 0 };
    const p2 = { x: 1, y: 2, z: 0 };
    const p3 = { x: 2, y: 3, z: 0 };

    const start = cubicBezier(p0, p1, p2, p3, 0);
    expect(start.point).toEqual(p0);
    expect(Math.hypot(start.tangent.x, start.tangent.y, start.tangent.z)).toBeCloseTo(1, 5);

    const end = cubicBezier(p0, p1, p2, p3, 1);
    expect(end.point).toEqual(p3);
  });

  it('expands L-system grammar deterministically', () => {
    const out = expandLSystem('F', { F: 'F[+F]' }, 2);
    expect(out).toBe('F[+F][+F[+F]]');
  });
});
