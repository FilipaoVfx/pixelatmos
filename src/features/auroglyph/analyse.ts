/**
 * Reads a tiny copy of the picture to decide what is background, where the
 * subject is and how bright everything is. No model and no upload: it compares
 * each pixel with the colours at the frame edges, and with what stayed still.
 */
import { HEIGHT, WIDTH } from './timeline';

export const GRID_W = 64;
export const GRID_H = 36;
const CELLS = GRID_W * GRID_H;

type RGB = [number, number, number];

export interface Analysis {
  /** Background colour per row: left RGB then right RGB, 0..1. */
  bg: Float32Array;
  /** Subject likelihood per cell, 0..1. */
  mask: Float32Array;
  /** 1 where the picture may be subject, lower where it has stayed still. */
  focus: Float32Array;
  plate: Float32Array;
  heat: Float32Array;
  /** How far motion can be trusted to find the subject, 0..1. */
  trust: number;
  /** How well the background separates from the subject, 0..1. */
  conf: number;
  /** Crop width that fills a 9:16 frame, as a fraction of the source width. */
  fill: number;
  cropX: number;
  cropW: number;
  low: number;
  high: number;
}

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const ramp = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
const lum = (c: RGB) => c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114;
const dist = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const median = (list: RGB[]) => list.sort((a, b) => lum(a) - lum(b))[list.length >> 1];

/**
 * @param data   RGBA pixels of a GRID_W x GRID_H copy of the frame
 * @param aspect source width / height
 * @param live   camera feed: keep the subject centred, never zoom out
 */
export function analyse(prev: Analysis | null, data: Uint8ClampedArray, aspect: number, live: boolean): Analysis {
  const mix = (a: number | undefined, b: number, k: number) => (prev && a !== undefined ? a + (b - a) * k : b);
  const at = (x: number, y: number): RGB => {
    const i = (y * GRID_W + x) * 4;
    return [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255];
  };

  // 1. Background colour, row by row, from the left and right edges.
  const bg = prev?.bg ?? new Float32Array(GRID_H * 6);
  let clutter = 0;
  for (let y = 0; y < GRID_H; y++) {
    const row: RGB[] = [];
    for (let x = 0; x < GRID_W; x++) row.push(at(x, y));
    const middle = median(row.slice());
    let left = median(row.slice(0, 6));
    let right = median(row.slice(-6));
    const dl = dist(left, middle);
    const dr = dist(right, middle);
    // Subject standing at one edge: trust the other one.
    if (dl > 0.2 && dr <= 0.2) left = right;
    else if (dr > 0.2 && dl <= 0.2) right = left;
    for (let x = 0; x < 6; x++) clutter += Math.min(dist(row[x], left), dist(row[GRID_W - 1 - x], right)) / 6 / GRID_H;
    for (let k = 0; k < 3; k++) {
      bg[y * 6 + k] = mix(bg[y * 6 + k], left[k], 0.1);
      bg[y * 6 + 3 + k] = mix(bg[y * 6 + 3 + k], right[k], 0.1);
    }
  }

  // 2. What moved in the last few seconds is the subject; still scenery steps back.
  const plate = prev?.plate ?? new Float32Array(CELLS);
  const heat = prev?.heat ?? new Float32Array(CELLS);
  let moving = 0;
  for (let i = 0; i < CELLS; i++) {
    const v = lum([data[i * 4] / 255, data[i * 4 + 1] / 255, data[i * 4 + 2] / 255]);
    if (prev) {
      heat[i] = Math.max(heat[i] * 0.985, clamp((Math.abs(v - plate[i]) - 0.03) * 9));
      plate[i] += (v - plate[i]) * 0.25;
    } else {
      plate[i] = v;
    }
    if (heat[i] > 0.3) moving++;
  }
  moving /= CELLS;
  const trust = prev ? mix(prev.trust, ramp(moving, 0.015, 0.045) * (1 - ramp(moving, 0.45, 0.65)), 0.12) : 0;
  const focus = new Float32Array(CELLS);
  for (let y = 0; y < GRID_H; y++) {
    // A still chest between two moving edges belongs to the subject.
    let first = GRID_W;
    let last = -1;
    for (let x = 0; x < GRID_W; x++) {
      if (heat[y * GRID_W + x] > 0.4) {
        first = Math.min(first, x);
        last = x;
      }
    }
    for (let x = 0; x < GRID_W; x++) {
      let h = x > first && x < last ? 1 : 0;
      for (let j = -2; j <= 2 && h < 1; j++) {
        for (let i = -2; i <= 2; i++) {
          const near = heat[clamp(y + j, 0, GRID_H - 1) * GRID_W + clamp(x + i, 0, GRID_W - 1)];
          h = Math.max(h, near * (1 - 0.12 * (Math.abs(i) + Math.abs(j))));
        }
      }
      focus[y * GRID_W + x] = 1 - trust * 0.85 * (1 - Math.min(1, h * 1.6));
    }
  }

  // 3. Subject = differs from the background and was not ruled out by motion.
  const mask = new Float32Array(CELLS);
  const columns = new Float32Array(GRID_W);
  const lums: number[] = [];
  let total = 0;
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      const f = x / (GRID_W - 1);
      const c = at(x, y);
      const b: RGB = [0, 0, 0];
      for (let k = 0; k < 3; k++) b[k] = bg[y * 6 + k] * (1 - f) + bg[y * 6 + 3 + k] * f;
      const q = ramp(dist(c, b), 0.14, 0.3) * focus[y * GRID_W + x];
      mask[y * GRID_W + x] = q;
      columns[x] += q;
      total += q;
      lums.push(lum(c));
    }
  }
  const cover = total / CELLS;
  const conf = (1 - ramp(clutter, 0.05, 0.13)) * (1 - ramp(cover, 0.5, 0.7)) * ramp(cover, 0.01, 0.03);

  // 4. Frame the subject.
  const fill = WIDTH / HEIGHT / aspect;
  const base = Math.min(1, fill);
  let cropX = 0.5;
  let cropW = base;
  if (conf > 0.35) {
    let run = 0;
    let x0 = 0;
    let x1 = GRID_W - 1;
    let sum = 0;
    for (let x = 0; x < GRID_W; x++) {
      const before = run;
      run += columns[x];
      sum += x * columns[x];
      if (before < total * 0.04 && run >= total * 0.04) x0 = x;
      if (before < total * 0.96 && run >= total * 0.96) x1 = x;
    }
    const extent = ((x1 - x0 + 1) / GRID_W) * 1.16;
    const widest = live ? base : Math.min(1, base * 2);
    cropW = clamp(extent, base, widest);
    cropX = extent > widest ? (sum / total + 0.5) / GRID_W : (x0 + x1 + 1) / 2 / GRID_W;
  }

  // 5. Exposure.
  lums.sort((a, b) => a - b);
  const darkest = Math.min(lums[Math.floor(CELLS * 0.03)], 0.4);
  const span = Math.max(0.35, lums[Math.floor(CELLS * 0.97)] - lums[Math.floor(CELLS * 0.03)]);

  const w = mix(prev?.cropW, cropW, 0.04);
  return {
    bg, mask, focus, plate, heat, trust, fill,
    conf: mix(prev?.conf, conf, 0.15),
    cropW: w,
    cropX: clamp(mix(prev?.cropX, cropX, 0.06), w / 2, 1 - w / 2),
    low: mix(prev?.low, darkest, 0.1),
    high: mix(prev?.high, darkest + span, 0.1),
  };
}

export const CAPTION_HEIGHT = 240;
export const CAPTION_LOW = 1370;
export const CAPTION_HIGH = 210;

/** Lower or upper third, whichever covers less of the subject. */
export function captionTop(a: Analysis | null): number {
  if (!a || a.conf < 0.35) return CAPTION_LOW;
  const load = (top: number) => {
    let n = 0;
    for (let y = top; y < top + CAPTION_HEIGHT; y += 20) {
      const v = 0.5 + ((y / HEIGHT - 0.5) * a.cropW) / a.fill;
      if (v < 0 || v >= 1) continue;
      for (let x = 0.2; x < 0.8; x += 0.05) {
        const gx = clamp(Math.floor((a.cropX + (x - 0.5) * a.cropW) * GRID_W), 0, GRID_W - 1);
        n += a.mask[Math.floor(v * GRID_H) * GRID_W + gx];
      }
    }
    return n;
  };
  return load(CAPTION_LOW) <= load(CAPTION_HIGH) + 4 ? CAPTION_LOW : CAPTION_HIGH;
}
