/**
 * Veil bettas: calm, not interactive, in 3D. Everything is a function of time,
 * so nothing drifts or needs a warm-up. The body and fins lie along the path
 * the head has already swum, which is what makes the tail trail like silk.
 *
 * Coordinates: x right, y up, z towards the viewer.
 */
import type { BettaTail, VeilFish, VeilLook } from '../../data/bettas';

export type Vec = [number, number, number];

/** Length of the recorded loop. In loop mode every motion fits it exactly. */
export const VEIL_LOOP_SECONDS = 20;

const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec): Vec => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Angular speed of a motion; in loop mode, the nearest one that repeats every loop. */
export function rate(speed: number, loop: boolean): number {
  if (!loop) return speed;
  const base = TAU / VEIL_LOOP_SECONDS;
  return Math.round(speed / base) * base;
}

/** Fish and path shrink together on tall screens. */
export const veilScale = (aspect: number) => Math.min(1.05, 0.35 + aspect * 0.4);

/** Where the head of a fish is at a given time. */
export function headAt(time: number, look: VeilLook, index: number, aspect: number, loop: boolean): Vec {
  const w = (speed: number) => rate(speed, loop);
  const a = w(TAU / 27) * time + look.seed + index * Math.PI;
  // Slow changes of mood, so the live version does not retrace the same line.
  const m1 = 1 + 0.16 * Math.sin(w(0.113) * time + look.seed * 3);
  const m2 = 1 + 0.22 * Math.sin(w(0.087) * time + look.seed * 5);
  const k = veilScale(aspect);
  // Wide screens get wide turns, so the body never has to fold on itself.
  const wide = Math.min(1.05, aspect * 0.56) / k;
  let p: Vec;
  switch (look.path) {
    case 'eight':
      p = [wide * m1 * Math.sin(a), 0.13 * m2 * Math.sin(2 * a + 0.6), 0.5 * Math.cos(a) + 0.16 * Math.sin(2 * a)];
      break;
    case 'rise':
      p = [0.74 * wide * m1 * Math.sin(a), 0.19 * m2 * Math.cos(a), 0.52 * Math.cos(a + 0.7)];
      break;
    case 'close':
      p = [0.85 * wide * m1 * Math.sin(a), 0.1 * m2 * Math.sin(2 * a), 0.5 * Math.cos(a)];
      break;
    case 'around': // circles the wood of a planted tank, low and to one side of it
      p = [0.12 + 0.86 * wide * m1 * Math.sin(a), -0.3 + 0.15 * m2 * Math.sin(2 * a + 0.4), 0.5 * Math.cos(a) + 0.06];
      break;
    default: // orbit
      p = [wide * m1 * Math.sin(a), 0.1 * m2 * Math.sin(2 * a + 0.9), 0.56 * Math.cos(a)];
  }
  return [p[0] * k, (p[1] + (aspect < 1 ? 0.12 : look.path === 'rise' ? 0.14 : 0.24)) * k, p[2] * k];
}

// --- Topology ---------------------------------------------------------------

interface FinSpec {
  part: number;
  rays: number;
  segments: number;
  /** Position along the body where the fin starts, front to back. */
  from: number;
  to: number;
  /** Ray angles in degrees: 0 points straight back, 90 up. */
  angles: [number, number];
  /** Ray lengths in body half-lengths. */
  lengths: [number, number];
  droop: number;
  /** Sideways billow. */
  wave: number;
  phase: number;
  /** -1 or 1 for paired fins that leave the body sideways. */
  side?: number;
}

/** Drawn back to front. */
const FINS: FinSpec[] = [
  { part: 2, rays: 26, segments: 18, from: 0.98, to: 0.98, angles: [50, -58], lengths: [1.35, 1.75], droop: 0.4, wave: 0.34, phase: 1.9 },
  { part: 1, rays: 34, segments: 20, from: 1, to: 1, angles: [60, -66], lengths: [1.5, 1.9], droop: 0.34, wave: 0.3, phase: 0 },
  { part: 3, rays: 18, segments: 14, from: 0.42, to: 0.88, angles: [74, 34], lengths: [0.72, 1.15], droop: 0.3, wave: 0.2, phase: 0.8 },
  { part: 4, rays: 26, segments: 16, from: 0.36, to: 0.97, angles: [-76, -36], lengths: [0.7, 1.5], droop: 0.34, wave: 0.25, phase: 2.6 },
  { part: 5, rays: 3, segments: 14, from: 0.27, to: 0.3, angles: [-74, -58], lengths: [1.15, 1], droop: 0.2, wave: 0.2, phase: 4.1, side: -1 },
  // The far pectoral only shows on dumbos; on the rest the body hides it.
  { part: 6, rays: 8, segments: 6, from: 0.3, to: 0.3, angles: [28, -38], lengths: [0, 0], droop: 0.05, wave: 0.12, phase: 1.3, side: -1 },
];
const NEAR_FINS: FinSpec[] = [
  { part: 5, rays: 3, segments: 14, from: 0.27, to: 0.3, angles: [-70, -54], lengths: [1.1, 0.95], droop: 0.2, wave: 0.2, phase: 5.3, side: 1 },
  { part: 6, rays: 8, segments: 6, from: 0.3, to: 0.3, angles: [28, -38], lengths: [0.42, 0.42], droop: 0.05, wave: 0.12, phase: 0.4, side: 1 },
];

/** How a tail shape departs from the veiltail above. Same grids, so every fish shares one index list. */
interface Shape {
  /** By part: tail (1, and its underlayer 2), dorsal 3, anal 4, ventrals 5, pectorals 6. */
  fins: Record<number, Partial<Pick<FinSpec, 'from' | 'to' | 'angles' | 'lengths' | 'droop' | 'wave'>>>;
  /** How much rays close towards the back on their way out. */
  curl: number;
  /** Stretch of the tail and the anal fin. */
  trail: [number, number];
  /** Length of the cloth between two spikes of a crowntail. */
  web?: number;
  /** Depth of the cleft between the lobes of a double tail. */
  cleft?: number;
}
const SHAPES: Record<Exclude<BettaTail, 'veiltail'>, Shape> = {
  // The tail opens to a half circle, and the other fins grow until they meet it.
  halfmoon: {
    fins: {
      1: { angles: [92, -92], lengths: [1.3, 1.3], droop: 0.05, wave: 0.2 },
      2: { angles: [84, -88], lengths: [1.18, 1.22], droop: 0.06, wave: 0.22 },
      3: { from: 0.4, to: 0.9, angles: [100, 58], lengths: [0.8, 1.12], droop: 0.05, wave: 0.14 },
      4: { angles: [-84, -62], lengths: [0.7, 1.32], droop: 0.1, wave: 0.18 },
    },
    curl: 0.06, trail: [1, 0.86],
  },
  // Rays grow past the cloth and end in spikes.
  crowntail: {
    fins: {
      1: { angles: [80, -84], lengths: [1.4, 1.5], droop: 0.12, wave: 0.2 },
      2: { angles: [74, -78], lengths: [1.2, 1.3], droop: 0.14, wave: 0.22 },
      3: { angles: [92, 50], lengths: [0.75, 1.2], droop: 0.1, wave: 0.14 },
      4: { angles: [-82, -54], lengths: [0.75, 1.45], droop: 0.14, wave: 0.18 },
    },
    curl: 0.12, trail: [1.04, 0.88], web: 0.52,
  },
  // Two lobes with a cleft between them, and a dorsal almost as wide as the anal fin.
  doubletail: {
    fins: {
      1: { angles: [84, -84], lengths: [1.32, 1.42], droop: 0.08, wave: 0.2 },
      2: { angles: [76, -78], lengths: [1.15, 1.25], droop: 0.1, wave: 0.22 },
      3: { from: 0.3, to: 0.94, angles: [100, 52], lengths: [0.95, 1.2], droop: 0.08, wave: 0.15 },
      4: { from: 0.32, angles: [-86, -58], lengths: [0.85, 1.4], droop: 0.12, wave: 0.18 },
    },
    curl: 0.1, trail: [1.02, 0.88], cleft: 0.72,
  },
  // Short fins, close to the wild fish.
  plakat: {
    fins: {
      1: { angles: [70, -70], lengths: [0.78, 0.78], droop: 0.02, wave: 0.09 },
      2: { angles: [60, -62], lengths: [0.66, 0.68], droop: 0.02, wave: 0.1 },
      3: { from: 0.5, to: 0.84, angles: [92, 48], lengths: [0.46, 0.62], droop: 0.02, wave: 0.07 },
      4: { from: 0.4, angles: [-80, -46], lengths: [0.4, 0.78], droop: 0.04, wave: 0.09 },
      5: { lengths: [0.8, 0.7] },
    },
    curl: 0.08, trail: [1, 0.9],
  },
  // A halfmoon whose pectorals are as large as wings.
  dumbo: {
    fins: {
      1: { angles: [84, -86], lengths: [1.14, 1.2], droop: 0.07, wave: 0.2 },
      2: { angles: [76, -80], lengths: [1.02, 1.08], droop: 0.08, wave: 0.22 },
      3: { from: 0.44, to: 0.86, angles: [96, 58], lengths: [0.66, 0.92], droop: 0.06, wave: 0.14 },
      4: { angles: [-82, -58], lengths: [0.65, 1.22], droop: 0.12, wave: 0.18 },
      6: { angles: [58, -82], lengths: [0.66, 0.78], droop: 0.08, wave: 0.16 },
    },
    curl: 0.08, trail: [1, 0.86],
  },
};
const shaped = (f: FinSpec, shape: Shape | undefined): FinSpec => (shape?.fins[f.part] ? { ...f, ...shape.fins[f.part] } : f);

const BODY_ROWS = 34;
const BODY_SIDES = 20;

/** x y z, normal x y z, u, v, part. */
export const VEIL_STRIDE = 9;
const gridSize = (f: FinSpec) => (f.rays + 1) * (f.segments + 1);
const VERTICES = [...FINS, ...NEAR_FINS].reduce((n, f) => n + gridSize(f), 0) + (BODY_ROWS + 1) * (BODY_SIDES + 1) + 8;

/** Where the body and eyes sit in VEIL_INDICES: [start, count]. */
export const VEIL_BODY_RANGE: [number, number] = [0, 0];

function buildIndices(): Uint16Array {
  const out: number[] = [];
  let base = 0;
  const grid = (columns: number, rows: number) => {
    for (let i = 0; i < columns; i++) {
      for (let j = 0; j < rows; j++) {
        const a = base + i * (rows + 1) + j;
        const b = a + rows + 1;
        out.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    base += (columns + 1) * (rows + 1);
  };
  FINS.forEach((f) => grid(f.rays, f.segments));
  VEIL_BODY_RANGE[0] = out.length;
  grid(BODY_ROWS, BODY_SIDES);
  for (let e = 0; e < 2; e++) {
    out.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
    base += 4;
  }
  VEIL_BODY_RANGE[1] = out.length - VEIL_BODY_RANGE[0];
  NEAR_FINS.forEach((f) => grid(f.rays, f.segments));
  return Uint16Array.from(out);
}
/** The same for every fish and every frame. */
export const VEIL_INDICES = buildIndices();

// --- Shape ------------------------------------------------------------------

const ALONG = [0, 0.05, 0.14, 0.3, 0.5, 0.7, 0.86, 1];
const BACK = [0.03, 0.105, 0.19, 0.27, 0.29, 0.245, 0.175, 0.13];
const BELLY = [0.04, 0.12, 0.205, 0.285, 0.3, 0.24, 0.165, 0.12];
function profile(curve: number[], s: number): number {
  for (let i = 1; i < ALONG.length; i++) {
    if (s <= ALONG[i]) {
      const t = (s - ALONG[i - 1]) / (ALONG[i] - ALONG[i - 1]);
      return mix(curve[i - 1], curve[i], t * t * (3 - 2 * t) * 0.5 + t * 0.5);
    }
  }
  return curve[curve.length - 1];
}

interface Frame {
  p: Vec;
  back: Vec;
  up: Vec;
  side: Vec;
}

const TRAIL_STEP = 0.06;
const TRAIL_MAX = 190;
const FRAMES = 72;

/** One fish, posed for one moment. */
export class VeilPose {
  data = new Float32Array(VERTICES * VEIL_STRIDE);
  /** Head depth, to draw the farther fish first. */
  depth = 0;
  private cursor = 0;
  private frames: Frame[] = [];
  private spacing = 1;

  update(time: number, look: VeilLook, index: number, aspect: number, loop: boolean): void {
    const fish = look.fish[index];
    const size = 0.43 * fish.size * veilScale(aspect);
    this.trail(time, look, index, aspect, loop, size);
    if (fish.flow) this.undulate(time, size, fish.flow, loop);
    this.depth = this.frames[0].p[2];
    this.cursor = 0;
    const w = (speed: number) => rate(speed, loop);
    for (const f of FINS) this.fin(f, fish, size, time, w);
    this.body(size);
    this.eyes(size);
    for (const f of NEAR_FINS) this.fin(f, fish, size, time, w);
  }

  /** Frames at even distances behind the head, along the path it has swum. */
  private trail(time: number, look: VeilLook, index: number, aspect: number, loop: boolean, size: number) {
    const reach = size * 4.3;
    this.spacing = reach / (FRAMES - 1);
    const points: Vec[] = [headAt(time, look, index, aspect, loop)];
    let previous = points[0];
    let walked = 0;
    for (let i = 1; i < TRAIL_MAX && points.length < FRAMES; i++) {
      const next = headAt(time - i * TRAIL_STEP, look, index, aspect, loop);
      const d = Math.hypot(next[0] - previous[0], next[1] - previous[1], next[2] - previous[2]);
      while (points.length < FRAMES && walked + d >= points.length * this.spacing) {
        const t = (points.length * this.spacing - walked) / (d || 1);
        points.push([mix(previous[0], next[0], t), mix(previous[1], next[1], t), mix(previous[2], next[2], t)]);
      }
      walked += d;
      previous = next;
    }
    while (points.length < FRAMES) points.push(points[points.length - 1]);

    // A fish bends less than its path does.
    const body = Math.min(FRAMES - 2, Math.round((size * 2) / this.spacing));
    const chord = [0, 1, 2].map((c) => (points[body][c] - points[0][c]) / body) as Vec;
    for (let i = 1; i < body; i++) points[i] = [0, 1, 2].map((c) => mix(points[0][c] + chord[c] * i, points[i][c], 0.55)) as Vec;

    // Past the tail root the cloth only half remembers the path, or it would coil.
    const root = body;
    const straight = unit([0, 1, 2].map((c) => points[root][c] - points[Math.max(0, root - 6)][c]) as Vec);
    const memory = mix(0.3, 0.6, clamp((aspect - 0.5) / 1.1, 0, 1)); // tighter turns on tall screens
    for (let i = root + 1; i < FRAMES; i++) {
      const d = (i - root) * this.spacing;
      points[i] = [0, 1, 2].map((c) => mix(points[root][c] + straight[c] * d, points[i][c], memory)) as Vec;
    }
    this.frames = points.map((p, i) => {
      const a = points[Math.max(0, i - 1)];
      const b = points[Math.min(FRAMES - 1, i + 1)];
      const back = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      const side = unit(cross(back, [0, 1, 0.22]));
      return { p, back, side, up: cross(side, back) };
    });
  }

  /** A slow S through the body that grows towards the tail. */
  private undulate(time: number, size: number, flow: number, loop: boolean) {
    for (let i = 0; i < FRAMES; i++) {
      const s = (i * this.spacing) / (size * 2);
      const a = 0.085 * flow * size * Math.pow(Math.min(1.6, s), 1.6) * Math.sin(rate(2.36, loop) * time - s * 3.3);
      const f = this.frames[i];
      f.p = [0, 1, 2].map((c) => f.p[c] + f.side[c] * a + f.up[c] * a * 0.35) as Vec;
    }
  }

  private at(distance: number): Frame {
    const f = clamp(distance / this.spacing, 0, FRAMES - 1.001);
    const i = Math.floor(f);
    const t = f - i;
    const a = this.frames[i];
    const b = this.frames[i + 1];
    const m = (x: Vec, y: Vec): Vec => [mix(x[0], y[0], t), mix(x[1], y[1], t), mix(x[2], y[2], t)];
    return { p: m(a.p, b.p), back: m(a.back, b.back), up: m(a.up, b.up), side: m(a.side, b.side) };
  }

  private put(p: Vec, n: Vec, u: number, v: number, part: number) {
    this.data.set([p[0], p[1], p[2], n[0], n[1], n[2], u, v, part], this.cursor);
    this.cursor += VEIL_STRIDE;
  }

  private fin(plain: FinSpec, fish: VeilFish, size: number, time: number, w: (s: number) => number) {
    const shape = fish.tail && fish.tail !== 'veiltail' ? SHAPES[fish.tail] : undefined;
    const f = shaped(plain, shape);
    const start = this.cursor;
    const phase = f.phase + fish.phase;
    const flow = f.part === 6 ? 1 : (fish.flow ?? 1);
    for (let i = 0; i <= f.rays; i++) {
      const q = i / f.rays;
      const s = mix(f.from, f.to, q);
      const upper = f.angles[0] > 0 && f.part !== 6;
      let height = 0;
      if (f.part <= 2) height = mix(0.12, -0.11, q);
      else if (f.part === 3) height = profile(BACK, s) - 0.05;
      else if (f.part === 4 || f.part === 5) height = -profile(BELLY, s) + 0.05;
      let distance = s * 2 * size;
      let lift = height * size;
      let angle = mix(f.angles[0], f.angles[1], q) * RAD;
      if (f.part === 6) angle += 0.32 * Math.sin(w(2.75) * time + phase);
      // Long rays are uneven, like a real veil that has grown out.
      const uneven = 1 + 0.05 * Math.sin(i * 0.9 + phase) + 0.022 * Math.sin(i * 2.9 + 1);
      // Spikes: every other ray carries the cloth only part of the way.
      const spike = shape?.web && f.part >= 1 && f.part <= 4 && i % 2 ? shape.web : 1;
      // Lobes: the middle of the tail barely grows.
      const lobe = shape?.cleft && f.part <= 2 ? 1 - shape.cleft * Math.exp(-(((q - 0.5) / 0.09) ** 2)) : 1;
      const reach = spike * lobe * mix(f.lengths[0], f.lengths[1], f.part <= 2 ? q : Math.sin(q * Math.PI * 0.5)) * size * uneven * (f.part === 6 ? 1 : fish.veil);
      // With flow the tail trails long and the lower fin tucks in, instead of one square block of cloth.
      const trail = shape ? (f.part <= 2 ? shape.trail[0] : f.part === 4 ? shape.trail[1] : 1) : fish.flow ? (f.part <= 2 ? 1.34 + 0.16 * Math.sin(q * 7 + phase) : f.part === 4 ? 0.74 : 0.92) : 1;
      const piece = (reach * trail) / f.segments;
      const sideways = f.side ?? 0;
      for (let j = 0; j <= f.segments; j++) {
        const u = j / f.segments;
        const swell = Math.sin(w(1.18) * time - u * 3.1 + q * 2.6 + phase);
        const ripple = Math.sin(w(1.96) * time - u * 6.4 + q * 5.2 + phase * 1.7);
        const breath = Math.sin(w(0.39) * time + phase);
        if (j) {
          // The wave bends each ray as it travels out to the tip.
          const bend = angle * (1 - (shape?.curl ?? 0.34) * u) + (0.24 * swell + 0.1 * ripple) * flow * u * (f.part === 6 ? 0.2 : shape ? 0.62 : 1);
          distance += Math.cos(bend) * piece;
          lift += Math.sin(bend) * piece * (1 + 0.1 * breath) - f.droop * piece * u * 1.25;
        }
        const frame = this.at(distance);
        const grow = Math.pow(u, 1.25);
        const out = f.wave * size * grow * (1.15 * swell + 0.5 * ripple) * Math.sqrt(flow) + sideways * size * (0.1 + (f.part === 6 ? 0.34 : 0.16) * u);
        const p: Vec = [0, 1, 2].map((c) => frame.p[c] + frame.up[c] * lift + frame.side[c] * out) as Vec;
        this.put(p, [0, 0, 1], u, upper ? i : i + 0.5, f.part);
      }
    }
    this.normals(start, f.rays, f.segments);
  }

  /** Cloth normals from neighbouring points; these are what make folds visible. */
  private normals(start: number, columns: number, rows: number) {
    const d = this.data;
    const index = (i: number, j: number) => start + (i * (rows + 1) + j) * VEIL_STRIDE;
    for (let i = 0; i <= columns; i++) {
      for (let j = 0; j <= rows; j++) {
        const l = index(Math.max(0, i - 1), j);
        const r = index(Math.min(columns, i + 1), j);
        const a = index(i, Math.max(0, j - 1));
        const b = index(i, Math.min(rows, j + 1));
        const n = unit(cross([d[r] - d[l], d[r + 1] - d[l + 1], d[r + 2] - d[l + 2]], [d[b] - d[a], d[b + 1] - d[a + 1], d[b + 2] - d[a + 2]]));
        d.set(n, index(i, j) + 3);
      }
    }
  }

  private body(size: number) {
    for (let i = 0; i <= BODY_ROWS; i++) {
      const s = i / BODY_ROWS;
      const frame = this.at(s * 2 * size);
      const back = profile(BACK, s) * size;
      const belly = profile(BELLY, s) * size;
      const width = 0.46 * (back + belly) * 0.5 * (1 - 0.55 * s * s);
      for (let j = 0; j <= BODY_SIDES; j++) {
        const a = (j / BODY_SIDES) * TAU;
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        const h = cos > 0 ? back : belly;
        const p = [0, 1, 2].map((c) => frame.p[c] + frame.up[c] * cos * h + frame.side[c] * sin * width) as Vec;
        const n = unit([0, 1, 2].map((c) => (frame.up[c] * cos) / h + (frame.side[c] * sin) / width) as Vec);
        this.put(p, n, s, cos, 0);
      }
    }
  }

  private eyes(size: number) {
    const frame = this.at(0.25 * size);
    for (const s of [-1, 1]) {
      const n = unit([0, 1, 2].map((c) => frame.side[c] * s - frame.back[c] * 0.25 + frame.up[c] * 0.1) as Vec);
      const centre = [0, 1, 2].map((c) => frame.p[c] + frame.up[c] * 0.045 * size + frame.side[c] * s * 0.085 * size) as Vec;
      for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const p = [0, 1, 2].map((c) => centre[c] + (frame.back[c] * x + frame.up[c] * y) * 0.058 * size) as Vec;
        this.put(p, n, x, y, 9);
      }
    }
  }
}
