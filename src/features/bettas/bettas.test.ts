import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BETTAS, posterPath, previewPath, sharePath } from '../../data/bettas';
import { cleanName, daylight } from './engine';
import { buildFish, createTank, feed, Mesh, step, type TankState } from './simulation';

const run = (s: TankState, look: (typeof BETTAS)[number]['look'], seconds: number, aspect: number) => {
  for (let i = 0; i < seconds * 60; i++) step(s, look, 1 / 60, aspect);
};

describe('collection', () => {
  it('has unique slugs, names and page copy', () => {
    for (const pick of [(b: (typeof BETTAS)[number]) => b.slug, (b) => b.name, (b) => b.summary, (b) => b.about.join()] as ((b: (typeof BETTAS)[number]) => string)[]) {
      expect(new Set(BETTAS.map(pick)).size).toBe(BETTAS.length);
    }
  });

  it('ships every image and preview the pages point to', () => {
    for (const { slug } of BETTAS) {
      for (const path of [posterPath(slug), sharePath(slug), previewPath(slug)]) expect(fs.existsSync(`public${path}`), path).toBe(true);
    }
  });
});

describe('simulation', () => {
  it.each(BETTAS.map((b) => [b.name, b.look] as const))('%s stays in view on wide and tall screens', (_, look) => {
    for (const aspect of [16 / 9, 21 / 9, 9 / 16]) {
      const s = createTank(look);
      run(s, look, 90, aspect);
      expect(Math.abs(s.fish.x)).toBeLessThan(aspect);
      expect(Math.abs(s.fish.y)).toBeLessThan(0.8);
      const mesh = new Mesh();
      buildFish(mesh, s, look, false);
      expect(mesh.length).toBeGreaterThan(0);
      expect(mesh.data.subarray(0, mesh.length).every(Number.isFinite)).toBe(true);
    }
  });

  it('replays exactly from a copy, which the seamless loop depends on', () => {
    const { look } = BETTAS[0];
    const a = createTank(look);
    run(a, look, 20, 16 / 9);
    const b = structuredClone(a);
    run(a, look, 5, 16 / 9);
    run(b, look, 5, 16 / 9);
    expect(b).toEqual(a);
  });

  it('swims to food and eats it', () => {
    const { look } = BETTAS[0];
    const s = createTank(look);
    feed(s, look, [0.6, 0.3]);
    expect(s.pellets).toHaveLength(1);
    run(s, look, 5, 16 / 9);
    expect(s.pellets).toHaveLength(0);
  });
});

describe('details', () => {
  it('cleans names', () => {
    expect(cleanName('  ana   maría ')).toBe('ANA MARÍA');
    expect(cleanName('a very long name indeed')).toHaveLength(14);
  });

  it('dims the water at night', () => {
    expect(daylight(12)).toBeCloseTo(1);
    expect(daylight(0)).toBeCloseTo(0.72);
  });
});
