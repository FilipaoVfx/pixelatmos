/**
 * How a betta swims, eats and flares, and the triangles that draw it.
 * Coordinates: y from -1 (bottom) to 1 (top), x from -aspect to aspect.
 */
import type { SwimLook } from '../../data/bettas';

export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const RAD = Math.PI / 180;

export type Point = [number, number];

/** Plain data only, so a tank can be copied with structuredClone. */
export interface TankState {
  time: number;
  /** Seeded, so a copied tank replays exactly the same way. */
  random: number;
  pulse: number;
  pellets: { x: number; y: number; phase: number }[];
  bubbles: { x: number; y: number; r: number; phase: number }[];
  ripples: { x: number; y: number; age: number }[];
  cursor: Point;
  cursorAge: number;
  hold: boolean;
  nextTurn: number;
  fish: { x: number; y: number; vx: number; vy: number; turn: number; dir: number; flare: number; phase: number; size: number };
}

function random(s: TankState): number {
  s.random = (s.random * 1664525 + 1013904223) >>> 0;
  return s.random / 4294967296;
}

/** Without a look it is an empty tank, for scenes that do not simulate one. */
export function createTank(look: SwimLook | null): TankState {
  const mirror = look?.scene === 'mirror';
  return {
    time: 0,
    random: Math.round((look?.seed ?? 1) * 1000),
    pulse: 0,
    pellets: [],
    bubbles: [],
    ripples: [],
    cursor: [0, 0],
    cursorAge: 99,
    hold: false,
    nextTurn: 16,
    fish: { x: mirror ? -0.75 : 0, y: 0, vx: 0, vy: 0, turn: look?.facing ?? 1, dir: look?.facing ?? 1, flare: 0.35, phase: 0, size: 0.5 },
  };
}

/** Body half length that lets the open tail fit in the frame. */
export function fishSize(look: SwimLook, aspect: number): number {
  if (look.scene === 'mirror') return Math.min(0.56, aspect * (aspect < 1 ? 0.25 : 0.27));
  return Math.min(0.68, aspect * (aspect < 1 ? 0.44 : 0.31));
}

export function step(s: TankState, look: SwimLook, dt: number, aspect: number): void {
  const f = s.fish;
  const mirror = look.scene === 'mirror';
  s.time += dt;
  s.cursorAge += dt;
  s.pulse *= Math.exp(-dt * 3);
  for (const r of s.ripples) r.age += dt;
  s.ripples = s.ripples.filter((r) => r.age < 4);
  for (const p of s.pellets) {
    p.y -= dt * 0.16;
    p.x += Math.sin(s.time * 2 + p.phase) * dt * 0.03;
  }
  s.pellets = s.pellets.filter((p) => p.y > -0.98);
  for (const b of s.bubbles) {
    b.y += dt * (0.25 + b.r * 6);
    b.x += Math.sin(s.time * 5 + b.phase) * dt * 0.05;
  }
  s.bubbles = s.bubbles.filter((b) => b.y < 1.05);

  f.size = fishSize(look, aspect);
  const nose = f.size;
  let tx: number;
  let ty: number;
  let eager = 0.9;
  let food = s.pellets[0];
  for (const p of s.pellets) if (Math.hypot(p.x - f.x, p.y - f.y) < Math.hypot(food.x - f.x, food.y - f.y)) food = p;
  const goal: Point | null = food ? [food.x, food.y] : s.cursorAge < 4 ? s.cursor : null;

  if (goal) {
    tx = mirror && !food ? -Math.abs(goal[0]) : goal[0];
    ty = clamp(goal[1], -0.72, 0.72);
    eager = food ? 2.6 : 1.5;
    const d = tx - f.x;
    if (mirror) f.dir = food && d < -nose * 0.3 ? -1 : 1;
    else if (Math.abs(d) > 0.22 * nose) f.dir = Math.sign(d);
    tx -= f.dir * nose;
  } else if (mirror) {
    f.dir = 1;
    const sway = Math.sin(s.time * 0.45);
    tx = -nose - (aspect < 1 ? 0.03 + (0.06 + 0.05 * sway) * aspect : 0.06 + 0.18 + 0.16 * sway);
    ty = 0.06 * Math.sin(s.time * 0.6);
  } else {
    if (s.time > s.nextTurn) {
      f.dir = -f.dir;
      s.nextTurn = s.time + 14 + random(s) * 12;
    }
    tx = Math.sin(s.time * 0.21 + 0.4 * f.dir) * Math.max(0, aspect - 1.1) * 0.45 + f.dir * nose * 0.3;
    ty = 0.14 * Math.sin(s.time * 0.43);
  }
  if (mirror) tx = Math.min(tx, -nose - 0.03);
  const limit = Math.max(0.05, aspect - nose * 0.4);
  tx = clamp(tx, -limit, limit);

  f.vx += ((tx - f.x) * eager * 2.2 - f.vx * 2.3) * dt;
  f.vy += ((ty - f.y) * eager * 2.2 - f.vy * 2.3) * dt;
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  f.turn += (f.dir - f.turn) * (1 - Math.exp(-dt * 4.5));
  f.phase += dt * (3 + Math.hypot(f.vx, f.vy) * 9);

  const mouth: Point = [f.x + f.dir * nose, f.y];
  let flare = s.hold ? 1 : 0.3 + 0.18 * Math.sin(s.time * 0.5);
  if (mirror) flare = Math.max(flare, clamp(1.25 + (f.x + nose) * 2.6, 0, 1));
  f.flare += (flare - f.flare) * (1 - Math.exp(-dt * 3.2));

  const eaten = s.pellets.filter((p) => Math.hypot(p.x - mouth[0], p.y - mouth[1]) < 0.13);
  if (eaten.length) {
    s.pellets = s.pellets.filter((p) => !eaten.includes(p));
    s.pulse = 1;
    ripple(s, mouth);
    for (let i = 0; i < 5; i++) {
      s.bubbles.push({ x: mouth[0], y: mouth[1] + 0.03 * i, r: 0.008 + random(s) * 0.014, phase: random(s) * 9 });
    }
  }
  if (random(s) < dt * 0.35) s.bubbles.push({ x: mouth[0], y: mouth[1] + 0.05, r: 0.007 + random(s) * 0.012, phase: random(s) * 9 });
}

export function ripple(s: TankState, [x, y]: Point): void {
  s.ripples = [{ x, y, age: 0 }, ...s.ripples].slice(0, 4);
}

export function feed(s: TankState, look: SwimLook, [x, y]: Point): void {
  ripple(s, [x, y]);
  // In the mirror scene only the real fish, on the left, can eat.
  const px = look.scene === 'mirror' ? Math.min(-0.08, -Math.abs(x)) : x;
  if (s.pellets.length < 8) s.pellets.push({ x: px, y, phase: random(s) * 9 });
}

// --- Geometry ---------------------------------------------------------------

/** Vertex layout: x, y, u, v, part, alpha. */
export const STRIDE = 6;
type Row = [number, number, number, number][];

export class Mesh {
  data = new Float32Array(STRIDE * 60000);
  length = 0;

  clear() {
    this.length = 0;
  }

  vertex(x: number, y: number, u: number, v: number, part: number, alpha: number) {
    if (this.length + STRIDE > this.data.length) return;
    this.data.set([x, y, u, v, part, alpha], this.length);
    this.length += STRIDE;
  }

  /** Columns of [x, y, u, v] joined by triangles. */
  grid(columns: Row[], part: number, alpha: number) {
    for (let i = 0; i < columns.length - 1; i++) {
      const a = columns[i];
      const b = columns[i + 1];
      for (let j = 0; j < a.length - 1; j++) {
        for (const p of [a[j], b[j], a[j + 1], a[j + 1], b[j], b[j + 1]]) this.vertex(p[0], p[1], p[2], p[3], part, alpha);
      }
    }
  }

  dot(x: number, y: number, r: number, part: number, alpha: number) {
    for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]) this.vertex(x + i * r, y + j * r, i, j, part, alpha);
  }
}

const ALONG = [0, 0.06, 0.15, 0.3, 0.5, 0.7, 0.85, 1];
const BACK = [0.04, 0.125, 0.21, 0.29, 0.325, 0.285, 0.22, 0.18];
const BELLY = [0.055, 0.135, 0.22, 0.305, 0.33, 0.27, 0.195, 0.16];

function profile(curve: number[], s: number): number {
  for (let i = 1; i < ALONG.length; i++) {
    if (s <= ALONG[i]) return mix(curve[i - 1], curve[i], (s - ALONG[i - 1]) / (ALONG[i] - ALONG[i - 1]));
  }
  return curve[7];
}

interface FinOptions {
  crown?: boolean;
  ruffle?: number;
  droop?: number;
  soft?: number;
}

/** Part ids match the fragment shader: 0 body, 1-5 fins, 9 eye, 10 gill. */
export function buildFish(mesh: Mesh, s: TankState, look: SwimLook, reflected: boolean): void {
  const fish = s.fish;
  const t = s.time;
  const { size, flare, phase } = fish;
  const facing = (fish.turn < 0 ? -1 : 1) * Math.max(0.14, Math.abs(fish.turn));
  const tilt = clamp(fish.vy * 0.45, -0.5, 0.5) * Math.sign(facing);
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  const place = (x: number, y: number): Point => {
    const a = x * facing * size;
    const b = y * size;
    const wx = fish.x + a * cos - b * sin;
    return [reflected ? -wx : wx, fish.y + a * sin + b * cos];
  };
  const speed = Math.hypot(fish.vx, fish.vy);
  const drag = clamp(speed * 0.55, 0, 0.6);
  const swing = 0.045 + 0.1 * clamp(speed, 0, 1);
  const spineY = (u: number) => swing * u * u * 1.6 * Math.sin(phase - u * 3.4) + 0.05 * u * (1 - u);
  const spineX = (u: number) => 1 - 2 * u;

  function fan(part: number, rays: number, segments: number, base: (q: number) => Point, angle: (q: number) => number, reach: (q: number) => number, o: FinOptions) {
    const columns: Row[] = [];
    const sub = o.crown ? 2 : 1;
    const count = rays * sub;
    for (let i = 0; i <= count; i++) {
      const q = i / count;
      let [x, y] = base(q);
      let a = angle(q);
      a = mix(a, Math.PI + (a > Math.PI ? 0.25 : -0.25), drag * 0.55);
      let len = reach(q) * (1 + 0.1 * flare);
      if (o.crown) len *= i % 2 ? 0.62 : 1.06;
      if (o.ruffle) len *= 1 + o.ruffle * Math.sin(i * 2.1) + o.ruffle * 0.6 * Math.sin(i * 5.3 + 1);
      const column: Row = [];
      for (let j = 0; j <= segments; j++) {
        const u = j / segments;
        const wave = Math.sin(t * 2.1 - u * 3.3 + q * 4.2 + part) * (0.2 - 0.1 * flare) * u + Math.sin(phase - 3.4 - u * 2.4) * (0.1 + 0.35 * drag) * u;
        const heading = a + wave * (o.soft ?? 1);
        if (j) {
          x += (Math.cos(heading) * len) / segments;
          y += (Math.sin(heading) * len) / segments - (((o.droop ?? 0) * len * u * 2) / segments) * (1 - 0.6 * flare) - (fish.vy * 0.35 * len * u) / segments;
        }
        const p = place(x, y);
        column.push([p[0], p[1], u, i / sub]);
      }
      columns.push(column);
    }
    mesh.grid(columns, part, 1);
  }

  const { crown, ruffle, droop } = look;
  const spread = look.spread * RAD * mix(0.84, 1.03, flare);
  const lift = -10 * flare;
  // Tail
  fan(1, crown ? 17 : 24, 14, (q) => [spineX(1) + 0.05, spineY(1) + mix(0.19, -0.17, q)], (q) => Math.PI - spread / 2 + spread * q,
    (q) => look.tail * (1 - 0.06 * Math.abs(q * 2 - 1) ** 3), { crown, ruffle, droop });
  // Dorsal
  fan(2, crown ? 10 : 13, 10, (q) => { const u = mix(0.47, 0.86, q); return [spineX(u), spineY(u) + profile(BACK, u) - 0.03]; }, (q) => (mix(108, 164, q) + lift) * RAD,
    (q) => look.dorsal * mix(0.5, 1, Math.sin((Math.min(1, q * 1.35) * Math.PI) / 2)), { crown, ruffle, droop: droop * 0.3 });
  // Anal
  fan(3, crown ? 14 : 18, 10, (q) => { const u = mix(0.36, 0.97, q); return [spineX(u), spineY(u) - profile(BELLY, u) + 0.03]; }, (q) => (mix(256, 206, q) - lift) * RAD,
    (q) => look.anal * mix(0.42, 1, q), { crown, ruffle, droop: droop * 0.5 });
  // Ventral
  fan(4, 3, 10, (q) => { const u = mix(0.25, 0.29, q); return [spineX(u), spineY(u) - profile(BELLY, u) + 0.04]; }, (q) => (mix(258, 236, q) + 12 * flare) * RAD, (q) => 0.82 - 0.12 * q, { soft: 1.5 });
  // Open gill cover
  if (flare > 0.05) fan(10, 7, 6, (q) => [spineX(0.2) - 0.02, mix(0.02, -0.17, q)], (q) => mix(215, 285, q) * RAD, () => 0.34 * flare, {});

  const body: Row[] = [];
  for (let i = 0; i <= 30; i++) {
    const u = i / 30;
    const column: Row = [];
    for (let j = 0; j <= 10; j++) {
      const v = j / 5 - 1;
      const p = place(spineX(u), spineY(u) + profile(v > 0 ? BACK : BELLY, u) * v);
      column.push([p[0], p[1], u, v]);
    }
    body.push(column);
  }
  mesh.grid(body, 0, 1);
  const eye = place(spineX(0.135), spineY(0.135) + 0.05);
  mesh.dot(eye[0], eye[1], 0.088 * size, 9, 1);
  // Pectoral, always fluttering
  fan(5, 6, 6, (q) => [spineX(0.3), mix(0.02, -0.1, q)], (q) => (mix(150, 215, q) + Math.sin(t * 9) * 14) * RAD, () => 0.42, {});
}
