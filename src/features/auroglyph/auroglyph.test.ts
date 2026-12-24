import { describe, expect, it } from 'vitest';
import { analyse, captionTop, CAPTION_HIGH, CAPTION_LOW, GRID_H, GRID_W, type Analysis } from './analyse';
import { cleanWord, distanceTransform } from './text';
import { columnsAt, DURATION, sweepAt, symbolsAt } from './timeline';

/** A flat backdrop with one rectangle of another colour on it. */
function frame(rect: { x: number; y: number; w: number; h: number }) {
  const d = new Uint8ClampedArray(GRID_W * GRID_H * 4);
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      const inside = x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
      d.set(inside ? [90, 60, 40, 255] : [190, 220, 240, 255], (y * GRID_W + x) * 4);
    }
  }
  return d;
}

/** Feeds the same frame until the smoothing has converged. */
function settle(data: Uint8ClampedArray, live = false): Analysis {
  let a = analyse(null, data, 16 / 9, live);
  for (let i = 0; i < 120; i++) a = analyse(a, data, 16 / 9, live);
  return a;
}

describe('timeline', () => {
  it('starts and ends on the untouched picture so the clip loops', () => {
    expect(symbolsAt(0)).toBe(0);
    expect(symbolsAt(DURATION - 0.001)).toBe(0);
  });

  it('counts the characters actually drawn at full density', () => {
    expect(columnsAt(6)).toBe(120);
    expect(symbolsAt(6)).toBe(120 * 128);
  });

  it('never uncovers characters while the sweep advances', () => {
    for (let t = 1.65; t < 2.8; t += 0.05) {
      expect(sweepAt(t)).toBeGreaterThanOrEqual(sweepAt(t - 0.05));
      expect(symbolsAt(t)).toBeGreaterThanOrEqual(symbolsAt(t - 0.05));
    }
  });
});

describe('analyse', () => {
  it('separates a dark subject from a bright backdrop', () => {
    const a = settle(frame({ x: 40, y: 10, w: 10, h: 20 }));
    expect(a.conf).toBeGreaterThan(0.9);
    expect(a.mask[20 * GRID_W + 45]).toBeGreaterThan(0.9);
    expect(a.mask[20 * GRID_W + 5]).toBeLessThan(0.05);
  });

  it('moves the crop onto an off-centre subject and stays inside the picture', () => {
    const a = settle(frame({ x: 48, y: 10, w: 8, h: 20 }));
    expect(a.cropX).toBeGreaterThan(0.7);
    expect(a.cropX + a.cropW / 2).toBeLessThanOrEqual(1);
  });

  it('zooms out for a wide subject, but never on a live camera', () => {
    const data = frame({ x: 18, y: 10, w: 28, h: 12 });
    expect(settle(data).cropW).toBeGreaterThan(0.45);
    expect(settle(data, true).cropW).toBeCloseTo(9 / 16 / (16 / 9), 3);
  });

  it('falls back to a plain centre crop when there is no subject', () => {
    const a = settle(frame({ x: 0, y: 0, w: 0, h: 0 }));
    expect(a.conf).toBe(0);
    expect(a.cropX).toBeCloseTo(0.5);
  });

  it('produces finite numbers from the very first frame', () => {
    const a = analyse(null, frame({ x: 30, y: 8, w: 9, h: 9 }), 9 / 16, false);
    for (const n of [a.conf, a.cropX, a.cropW, a.low, a.high, a.trust, ...a.bg, ...a.focus]) {
      expect(Number.isFinite(n)).toBe(true);
    }
  });

  it('puts the caption away from the subject', () => {
    expect(captionTop(null)).toBe(CAPTION_LOW);
    expect(captionTop(settle(frame({ x: 27, y: 20, w: 10, h: 14 })))).toBe(CAPTION_HIGH);
  });
});

describe('text', () => {
  it('cleans what people type', () => {
    expect(cleanWord('  ana maría ')).toBe('ANAMARÍA');
    expect(cleanWord('pixelatmosphere')).toBe('PIXELATMO');
    expect(cleanWord('   ')).toBe('');
  });

  it('measures squared distance to the nearest seed', () => {
    const a = new Float64Array(25).fill(1e9);
    a[12] = 0; // centre of a 5x5 grid
    const d = distanceTransform(a, 5, 5);
    expect(d[12]).toBe(0);
    expect(d[13]).toBe(1);
    expect(d[0]).toBe(8);
  });
});
