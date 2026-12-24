import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LIVE_ITEMS, PIECES, playerUrl } from '../../data/live-art';
import { cssMatrix, FULL, isUsable, squareToQuad, type Quad } from './homography';

const project = (m: number[], x: number, y: number) => {
  const w = m[6] * x + m[7] * y + m[8];
  return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w];
};

describe('fitting to a wall', () => {
  it('sends each corner of the picture to the corner that was dragged', () => {
    const quad: Quad = [[0.1, 0.05], [0.9, 0.2], [0.8, 0.95], [0.15, 0.8]];
    const m = squareToQuad(quad);
    [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([x, y], i) => {
      const [px, py] = project(m, x, y);
      expect(px).toBeCloseTo(quad[i][0]);
      expect(py).toBeCloseTo(quad[i][1]);
    });
  });

  it('leaves an untouched picture alone', () => {
    expect(cssMatrix(FULL, 1600, 900)).toBe('matrix3d(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1)');
  });

  it('refuses shapes that fold over themselves', () => {
    expect(isUsable(FULL)).toBe(true);
    expect(isUsable([[1, 0], [0, 0], [1, 1], [0, 1]])).toBe(false);
    expect(isUsable([[0, 0], [1, 0], [0.2, 0.2], [0, 1]])).toBe(false);
  });
});

describe('live pieces', () => {
  it('have unique addresses and ship every file they point to', () => {
    expect(new Set(LIVE_ITEMS.map((i) => i.slug)).size).toBe(LIVE_ITEMS.length);
    for (const i of LIVE_ITEMS) for (const path of [i.poster, i.share, i.preview]) expect(fs.existsSync(`public${path}`), path).toBe(true);
    for (const p of PIECES) expect(fs.existsSync(`public/players/${p.player.file}`), p.slug).toBe(true);
  });

  it('turn page options into player options and ignore anything else', () => {
    const romeo = PIECES.find((p) => p.slug === 'romeo-and-juliet')!;
    expect(playerUrl(romeo, '', { fps: 30 })).toBe('/players/romeo-and-juliet.html?fondo=&fps=0');
    const asked = playerUrl(romeo, '?style=classic&dance=choreographed&title=0&fps=60&brightness=80', { fps: 30 });
    expect(Object.fromEntries(new URL(asked, 'https://x.y').searchParams)).toEqual({ fondo: '', danza: '1', estilo: '1', titulo: 'false', fps: '1', brillo: '80' });
    expect(playerUrl(romeo, '?style=nope&brightness=9999&x=<script>', { fps: 30 })).toBe('/players/romeo-and-juliet.html?fondo=&fps=0');
    expect(playerUrl(PIECES.find((p) => p.slug === 'endless-agate')!, '', { fps: 60 })).toMatch(/#agata$/);
  });
});
