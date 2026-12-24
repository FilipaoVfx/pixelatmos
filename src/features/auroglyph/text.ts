const HEAVY = '"Arial Black", Impact, Roboto, sans-serif';
const MONO = 'Consolas, "SF Mono", Menlo, "Courier New", monospace';

export const MAX_WORD = 9;

/** Uppercase, no spaces, at most MAX_WORD characters. */
export function cleanWord(raw: string): string {
  return Array.from(raw.toUpperCase().replace(/\s/g, '')).slice(0, MAX_WORD).join('');
}

function context(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d', { willReadFrequently: true })!;
}

export const FIELD_W = 256;
export const FIELD_H = 384;

/** Squared euclidean distance to the nearest zero cell (Felzenszwalb & Huttenlocher). */
export function distanceTransform(a: Float64Array, w: number, h: number): Float64Array {
  const pass = (len: number, get: (q: number) => number, set: (q: number, d: number) => void) => {
    const f = new Float64Array(len);
    const v = new Int32Array(len);
    const z = new Float64Array(len + 1);
    let k = 0;
    for (let q = 0; q < len; q++) f[q] = get(q);
    z[0] = -Infinity;
    z[1] = Infinity;
    for (let q = 1; q < len; q++) {
      let s: number;
      do {
        const p = v[k];
        s = (f[q] + q * q - f[p] - p * p) / (2 * q - 2 * p);
      } while (s <= z[k] && --k > -1);
      v[++k] = q;
      z[k] = s;
      z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < len; q++) {
      while (z[k + 1] < q) k++;
      set(q, (q - v[k]) ** 2 + f[v[k]]);
    }
  };
  for (let x = 0; x < w; x++) pass(h, (q) => a[q * w + x], (q, d) => { a[q * w + x] = d; });
  for (let y = 0; y < h; y++) pass(w, (q) => a[y * w + q], (q, d) => { a[y * w + q] = d; });
  return a;
}

/** Signed distance field of the word stacked in rows, in scene units (128 px = 1). */
export function wordField(word: string): Float32Array {
  const g = context(FIELD_W, FIELD_H);
  const chars = Array.from(word);
  const perRow = chars.length < 3 ? 1 : chars.length < 7 ? 2 : 3;
  const rows = Math.ceil(chars.length / perRow);
  const rowH = Math.min((FIELD_H - 24) / rows, 170);
  const top = (FIELD_H - rowH * rows) / 2;
  g.fillStyle = '#fff';
  g.font = `900 200px ${HEAVY}`;
  for (let r = 0; r < rows; r++) {
    const row = chars.slice(r * perRow, (r + 1) * perRow);
    const colW = (FIELD_W - 20) / row.length;
    row.forEach((char, i) => {
      const m = g.measureText(char);
      const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight || 1;
      const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 1;
      const sy = (rowH - 12) / h;
      const sx = Math.min((colW - 10) / w, sy * 1.25);
      g.setTransform(sx, 0, 0, sy, 10 + colW * (i + 0.5) - (w * sx) / 2, top + rowH * r + 6);
      g.fillText(char, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
    });
  }
  const px = g.getImageData(0, 0, FIELD_W, FIELD_H).data;
  const seeds = (inside: boolean) =>
    Float64Array.from({ length: FIELD_W * FIELD_H }, (_, i) => (px[i * 4 + 3] > 127 === inside ? 0 : 1e9));
  const outer = distanceTransform(seeds(true), FIELD_W, FIELD_H);
  const inner = distanceTransform(seeds(false), FIELD_W, FIELD_H);
  return Float32Array.from(outer, (d, i) => (Math.min(Math.sqrt(d), 400) - Math.min(Math.sqrt(inner[i]), 400)) / 128);
}

export interface Atlas {
  canvas: HTMLCanvasElement;
  /** Characters before the four edge strokes. */
  count: number;
}

/**
 * One row of glyphs plus four edge strokes. By default characters are sorted by
 * how much ink they carry; `inOrder` keeps them readable as a repeated word.
 */
export function buildAtlas(chars: string, inOrder: boolean): Atlas {
  const cw = 48;
  const ch = 80;
  const probe = context(cw, ch);
  const draw = (g: CanvasRenderingContext2D, char: string, x: number) => {
    g.font = `700 74px ${MONO}`;
    g.textAlign = 'center';
    g.fillStyle = '#fff';
    g.fillText(char, x + cw / 2, 62, cw);
  };
  const ink = (char: string) => {
    probe.clearRect(0, 0, cw, ch);
    draw(probe, char, 0);
    const d = probe.getImageData(0, 0, cw, ch).data;
    let sum = 0;
    for (let i = 3; i < d.length; i += 4) sum += d[i];
    return sum;
  };
  const ordered = inOrder
    ? Array.from(chars)
    : Array.from(new Set(chars)).map((c) => ({ c, v: ink(c) })).sort((a, b) => a.v - b.v).map(({ c }) => c);
  const all = [...ordered, '|', '/', '—', '\\'];
  const g = context(cw * all.length, ch);
  g.fillStyle = '#000';
  g.fillRect(0, 0, g.canvas.width, ch);
  all.forEach((char, i) => {
    g.save();
    g.beginPath();
    g.rect(i * cw, 0, cw, ch);
    g.clip();
    draw(g, char, i * cw);
    g.restore();
  });
  return { canvas: g.canvas, count: ordered.length };
}
