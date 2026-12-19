import { describe, expect, it } from 'vitest';
import { decodeSeed, encodeSeed, hybridizeDNA } from '../src/botany/Hybridizer';
import { SPECIES_LIST } from '../src/botany/species';
import { generateBotanicalCloud } from '../src/botany/Generator';

describe('Hybridizer & Generator', () => {
  it('blends two species genomes smoothly', () => {
    const a = SPECIES_LIST[0];
    const b = SPECIES_LIST[1];
    const mid = hybridizeDNA(a, b, 0.5);

    expect(mid.petalLength).toBeCloseTo((a.petalLength + b.petalLength) * 0.5, 5);
    expect(mid.name).toContain('×');
  });

  it('encodes and decodes shareable URL seeds accurately', () => {
    const seed = {
      speciesA: 'velvet-rose',
      speciesB: 'sacred-lotus',
      blend: 0.42,
      petalCurl: 0.75,
    };
    const encoded = encodeSeed(seed);
    const decoded = decodeSeed(`#seed=${encoded}`);

    expect(decoded).toEqual(seed);
  });

  it('generates valid particle buffers with no NaN values', () => {
    const cloud = generateBotanicalCloud(SPECIES_LIST[0], 1024, 42);
    expect(cloud.count).toBe(1024);
    expect(cloud.positions.length).toBe(1024 * 3);
    for (let i = 0; i < cloud.positions.length; i++) {
      expect(Number.isFinite(cloud.positions[i])).toBe(true);
    }
  });
});
