import type { Look, SwimLook, VeilLook } from '../../data/bettas';
import { BACKDROP, BLUR, FISH, FISH_VERTEX, GLYPHS, INK, PAPER, QUAD_VERTEX, VEIL, VEIL_VERTEX } from './shaders';
import { buildFish, createTank, feed, Mesh, step, STRIDE, type Point, type TankState } from './simulation';
import { rate, VEIL_INDICES, VEIL_LOOP_SECONDS, VEIL_STRIDE, VeilPose } from './veil';

const RAMP = ' .·:;~+=vcxzoaXO0%#8&@';
const EDGES = '-/|\\';
const STEP = 1 / 60;
/** Swimming bettas react, so their loop has to dissolve back into its start. Veils repeat exactly. */
const SWIM_LOOP_SECONDS = 12;
const DISSOLVE_SECONDS = 1.5;
export const loopSeconds = (look: Look) => (look.scene === 'veil' ? VEIL_LOOP_SECONDS : SWIM_LOOP_SECONDS);
const CLIP_TYPES = ['video/mp4;codecs=avc1.640033', 'video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];

export interface Loop {
  blob: Blob;
  extension: 'mp4' | 'webm';
}
export class LoopCancelled extends Error {}
export class LoopUnsupported extends Error {}

interface Program {
  program: WebGLProgram;
  at(name: string): WebGLUniformLocation | null;
}
interface Target {
  texture: WebGLTexture;
  frame: WebGLFramebuffer;
  w: number;
  h: number;
}
interface Recording {
  steps: number;
  ghost: TankState | null;
  finish(): void;
  cancel(): void;
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** Uppercase letters and digits people can type as a name; empty means the default characters. */
export function cleanName(raw: string): string {
  return Array.from(raw.toUpperCase().replace(/\s+/g, ' ').trim()).slice(0, 14).join('');
}

/** Water is darker at night: 1 at noon, about 0.72 at midnight. */
export function daylight(hour: number): number {
  return 0.86 - 0.14 * Math.cos((hour / 24) * Math.PI * 2);
}

/** A betta swimming in a tank made of characters. */
export class BettaTank {
  private canvas: HTMLCanvasElement;
  private look: Look;
  private gl: WebGLRenderingContext;
  /** Swimming bettas only. */
  private state: TankState;
  /** Veil bettas only: they are a pure function of this clock. */
  private clock = 40;
  private poses: VeilPose[] = [];
  private mesh = new Mesh();
  private programs!: { backdrop: Program; fish: Program; blur: Program; glyphs: Program };
  private veil!: { paper: Program; cloth: Program; ink: Program; indices: WebGLBuffer };
  private quad!: WebGLBuffer;
  private vertices!: WebGLBuffer;
  private atlas!: WebGLTexture;
  private targets: { scene: Target; ghost: Target; blurA: Target; blurB: Target } | null = null;
  private cell: Point = [6, 10];
  private letters = '';
  private ramp = RAMP.length;
  private playing = true;
  private visible = true;
  private dirty = true;
  private carry = 0;
  private last = 0;
  private raf = 0;
  private quality = 1;
  private slowFrames = 0;
  private light = 1;
  private recording: Recording | null = null;
  private resizer: ResizeObserver;
  private watcher: IntersectionObserver;

  /** Throws when WebGL is not available. */
  constructor(canvas: HTMLCanvasElement, look: Look) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) throw new Error('WebGL is not available');
    this.canvas = canvas;
    this.look = look;
    this.gl = gl;
    this.state = createTank(look.scene === 'veil' ? null : look);
    if (look.scene === 'veil') this.poses = look.fish.map(() => new VeilPose());
    this.init();
    canvas.addEventListener('webglcontextlost', this.onLost);
    canvas.addEventListener('webglcontextrestored', this.onRestored);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.resizer = new ResizeObserver(() => { if (!this.recording) this.fit(); });
    this.resizer.observe(canvas);
    this.watcher = new IntersectionObserver((entries) => { this.visible = entries[entries.length - 1].isIntersecting; });
    this.watcher.observe(canvas);
    // Start with the fish already swimming, not dropped in place.
    this.advance(this.state, 180);
    this.raf = requestAnimationFrame(this.tick);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.recording?.cancel();
    this.resizer.disconnect();
    this.watcher.disconnect();
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored);
    document.removeEventListener('visibilitychange', this.onVisibility);
  }

  /** Draw with the letters of a name instead of the default characters. */
  setName(name: string) {
    this.letters = name;
    this.buildAtlas();
    this.dirty = true;
  }

  setPlaying(playing: boolean) {
    this.playing = playing;
    this.dirty = true;
  }

  /** Pointer in 0..1 canvas space: the fish follows it. */
  lookAt(x: number, y: number) {
    if (this.recording) return;
    this.state.cursor = this.toWorld(x, y);
    this.state.cursorAge = 0;
  }

  feed(x: number, y: number) {
    if (!this.recording && this.look.scene !== 'veil') feed(this.state, this.look, this.toWorld(x, y));
  }

  setFlare(on: boolean) {
    this.state.hold = on;
    if (on) this.state.pulse = 0.5;
  }

  /** One frame at any size, for a still wallpaper. */
  async still(width: number, height: number): Promise<Blob> {
    if (this.recording) throw new Error('Recording');
    this.resize(width, height);
    // Settle the fish into the new frame before the picture is taken.
    const pose = structuredClone(this.state);
    pose.cursorAge = 99;
    pose.pellets = [];
    this.advance(pose, 240);
    this.light = 1;
    this.paint(pose, null, 0);
    const blob = new Promise<Blob>((resolve, reject) => {
      this.canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('The image could not be created'))), 'image/png');
    });
    this.fit();
    return blob;
  }

  /** Records a loop whose last moments dissolve into its first frame. */
  record(width: number, height: number, bitrate = 12e6): Promise<Loop> {
    if (this.recording) return Promise.reject(new Error('Already recording'));
    const type = typeof MediaRecorder !== 'undefined' && 'captureStream' in this.canvas
      ? CLIP_TYPES.find((t) => MediaRecorder.isTypeSupported(t))
      : undefined;
    if (!type) return Promise.reject(new LoopUnsupported());

    return new Promise<Loop>((resolve, reject) => {
      this.resize(width, height);
      this.state.cursorAge = 99;
      this.state.pellets = [];
      this.state.ripples = [];
      this.state.hold = false;
      this.advance(this.state, 240);
      // The ghost replays the lead-in, so it lands on the first recorded frame as the loop ends.
      const ghost = this.look.scene === 'veil' ? null : structuredClone(this.state);
      this.advance(this.state, DISSOLVE_SECONDS * 60);
      this.light = 1;

      const stream = this.canvas.captureStream(30);
      const parts: Blob[] = [];
      let cancelled = false;
      const release = () => {
        stream.getTracks().forEach((t) => t.stop());
        this.recording = null;
        this.fit();
      };
      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: bitrate });
      } catch {
        release();
        reject(new LoopUnsupported());
        return;
      }
      const stop = () => { if (recorder.state !== 'inactive') recorder.stop(); };
      recorder.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
      recorder.onerror = () => { release(); reject(new Error('Recording failed')); };
      recorder.onstop = () => {
        release();
        if (cancelled) reject(new LoopCancelled());
        else if (!parts.length) reject(new Error('Recording was empty'));
        else resolve({ blob: new Blob(parts, { type: type.split(';')[0] }), extension: type.includes('mp4') ? 'mp4' : 'webm' });
      };
      this.recording = { steps: 0, ghost, finish: stop, cancel: () => { cancelled = true; stop(); } };
      this.carry = 0;
      this.clock = 0;
      this.paint(this.state, null, 0);
      recorder.start();
    });
  }

  // --- Loop ------------------------------------------------------------------

  private get aspect() {
    return this.canvas.width / this.canvas.height;
  }

  private advance(s: TankState, steps: number) {
    if (this.look.scene === 'veil') return;
    for (let i = 0; i < steps; i++) step(s, this.look, STEP, this.aspect);
  }

  private toWorld(x: number, y: number): Point {
    return [(x * 2 - 1) * this.aspect, 1 - y * 2];
  }

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick);
    const ms = now - this.last;
    if (ms < 15) return; // 60 fps is enough, also on 120 Hz screens
    this.last = now;
    const run = !!this.recording || (this.playing && this.visible);
    if (!run && !this.dirty) return;
    const seconds = loopSeconds(this.look);
    let blend = 0;
    if (run) {
      this.carry = Math.min(this.carry + ms / 1000, 0.1);
      while (this.carry >= STEP) {
        this.carry -= STEP;
        this.clock += STEP;
        this.advance(this.state, 1);
        const rec = this.recording;
        if (rec) {
          rec.steps++;
          if (rec.ghost && rec.steps > (seconds - DISSOLVE_SECONDS) * 60) this.advance(rec.ghost, 1);
          if (rec.steps >= seconds * 60) {
            rec.finish();
            break;
          }
        }
      }
      if (this.recording) blend = Math.max(0, Math.min(1, (this.recording.steps / 60 - (seconds - DISSOLVE_SECONDS)) / DISSOLVE_SECONDS));
      else if (ms < 500) this.pace(ms);
    }
    this.dirty = false;
    this.light = this.recording ? 1 : daylight(new Date().getHours() + new Date().getMinutes() / 60);
    this.paint(this.state, this.recording?.ghost ?? null, blend * blend * (3 - 2 * blend));
  };

  private pace(ms: number) {
    this.slowFrames = ms > 40 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 2);
    if (this.slowFrames < 30 || this.quality <= 0.5) return;
    this.slowFrames = 0;
    this.quality -= 0.25;
    this.fit();
  }

  private onLost = (e: Event) => {
    e.preventDefault();
    this.recording?.cancel();
  };
  private onRestored = () => {
    this.targets = null;
    this.init();
  };
  private onVisibility = () => {
    if (document.hidden) this.recording?.cancel();
  };

  // --- GPU setup ---------------------------------------------------------------

  private init() {
    const { gl } = this;
    this.programs = {
      backdrop: this.compile(QUAD_VERTEX, BACKDROP),
      fish: this.compile(FISH_VERTEX, FISH),
      blur: this.compile(QUAD_VERTEX, BLUR),
      glyphs: this.compile(QUAD_VERTEX, GLYPHS),
    };
    if (this.look.scene === 'veil') {
      this.veil = {
        paper: this.compile(QUAD_VERTEX, PAPER),
        cloth: this.compile(VEIL_VERTEX, VEIL),
        ink: this.compile(QUAD_VERTEX, INK),
        indices: gl.createBuffer()!,
      };
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.veil.indices);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, VEIL_INDICES, gl.STATIC_DRAW);
    }
    this.quad = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.vertices = gl.createBuffer()!;
    this.atlas = this.texture();
    this.fit();
  }

  private compile(vertex: string, fragment: string): Program {
    const { gl } = this;
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader failed');
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'a');
    gl.bindAttribLocation(program, 1, 'b');
    gl.bindAttribLocation(program, 2, 'c');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(program) ?? 'Link failed');
    const cache = new Map<string, WebGLUniformLocation | null>();
    return {
      program,
      at: (name) => {
        if (!cache.has(name)) cache.set(name, gl.getUniformLocation(program, name));
        return cache.get(name)!;
      },
    };
  }

  private texture(): WebGLTexture {
    const { gl } = this;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  private target(w: number, h: number): Target {
    const { gl } = this;
    const texture = this.texture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const frame = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return { texture, frame, w, h };
  }

  /** Match the canvas to its box on the page. */
  private fit() {
    const box = this.canvas.getBoundingClientRect();
    const density = Math.min(2, window.devicePixelRatio || 1) * this.quality;
    this.resize(Math.max(200, Math.round(box.width * density)), Math.max(200, Math.round(box.height * density)), (box.width < 700 ? 4 : 6) * density); // finer characters on phones
  }

  /** Any other size gets characters in proportion to it. */
  private resize(width: number, height: number, glyph = Math.min(width, height) / 108) {
    const { gl } = this;
    const ch = Math.max(5, Math.round(glyph));
    this.cell = [Math.max(3, Math.round(ch * 0.6)), ch];
    this.canvas.width = width;
    this.canvas.height = height;
    if (this.targets) {
      for (const t of Object.values(this.targets)) {
        gl.deleteTexture(t.texture);
        gl.deleteFramebuffer(t.frame);
      }
    }
    const w = Math.max(8, Math.round((width / this.cell[0]) * 3));
    const h = Math.max(8, Math.round((height / this.cell[1]) * 5));
    const half: [number, number] = [Math.max(4, w >> 2), Math.max(4, h >> 2)];
    this.targets = { scene: this.target(w, h), ghost: this.target(w, h), blurA: this.target(...half), blurB: this.target(...half) };
    this.buildAtlas();
    this.dirty = true;
  }

  private buildAtlas() {
    const { gl } = this;
    const [cw, ch] = this.cell;
    const canvas = document.createElement('canvas');
    const font = `700 ${Math.round(ch * 0.98)}px Consolas, "Cascadia Mono", Menlo, monospace`;
    const chars = this.letters ? this.byInk(this.letters, font) : Array.from(RAMP);
    this.ramp = chars.length;
    const all = [...chars, ...EDGES];
    canvas.width = cw * all.length;
    canvas.height = ch;
    const g = canvas.getContext('2d')!;
    g.fillStyle = '#000';
    g.fillRect(0, 0, canvas.width, ch);
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = font;
    all.forEach((char, i) => {
      g.save();
      g.beginPath();
      g.rect(i * cw, 0, cw, ch);
      g.clip();
      g.fillText(char, (i + 0.5) * cw, ch * 0.53);
      g.restore();
    });
    gl.bindTexture(gl.TEXTURE_2D, this.atlas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  }

  /** The name's own characters, lightest to heaviest, after blank and dots for the dark areas. */
  private byInk(name: string, font: string): string[] {
    const c = document.createElement('canvas');
    c.width = c.height = 40;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.font = font.replace(/\d+px/, '32px');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const ink = (char: string) => {
      g.clearRect(0, 0, 40, 40);
      g.fillText(char, 20, 20);
      return g.getImageData(0, 0, 40, 40).data.reduce((sum, v, i) => (i % 4 === 3 ? sum + v : sum), 0);
    };
    const letters = Array.from(new Set(name.replace(/\s/g, ''))).map((char) => ({ char, v: ink(char) }));
    return [' ', '.', '·', ':', ...letters.sort((a, b) => a.v - b.v).map(({ char }) => char)];
  }

  // --- Frame -----------------------------------------------------------------

  private bind(unit: number, texture: WebGLTexture, p: Program, name: string) {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(p.at(name), unit);
  }

  private drawQuad() {
    const { gl } = this;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.enableVertexAttribArray(0);
    gl.disableVertexAttribArray(1);
    gl.disableVertexAttribArray(2);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  private drawMesh(s: TankState, look: SwimLook, dim: number) {
    const { gl, mesh } = this;
    const p = this.programs.fish;
    gl.useProgram(p.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertices);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.data.subarray(0, mesh.length), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, STRIDE * 4, 0);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, STRIDE * 4, 16);
    const numbers: Record<string, number> = { t: s.time, asp: this.aspect, pat: look.pattern, band: look.band, seed: look.seed, spec: 0, pulse: s.pulse, dim };
    for (const [name, value] of Object.entries(numbers)) gl.uniform1f(p.at(name), value);
    const watching = s.cursorAge < 4;
    const gaze = (v: number) => Math.max(-1, Math.min(1, v * 1.5));
    gl.uniform2f(p.at('look'), watching ? gaze(s.cursor[0] - s.fish.x) : s.fish.dir * 0.4, watching ? gaze(s.cursor[1] - s.fish.y) : 0);
    const colors: Record<string, string> = { cBody: look.body, cBody2: look.body2, cFin: look.fin, cEdge: look.edge, cSpot: look.spot, cIri: look.iri };
    for (const [name, value] of Object.entries(colors)) gl.uniform3fv(p.at(name), rgb(value));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.length / STRIDE);
    gl.disable(gl.BLEND);
    mesh.clear();
  }

  private drawScene(s: TankState, look: SwimLook, target: Target) {
    const { gl, mesh } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
    gl.viewport(0, 0, target.w, target.h);
    const p = this.programs.backdrop;
    gl.useProgram(p.program);
    gl.uniform1f(p.at('t'), s.time);
    gl.uniform1f(p.at('asp'), this.aspect);
    gl.uniform3fv(p.at('water'), rgb(look.water).map((v) => v * this.light));
    this.drawQuad();
    mesh.clear();
    if (look.scene === 'mirror') {
      buildFish(mesh, s, look, true);
      this.drawMesh(s, look, 0.5);
      mesh.grid([[[-0.006, -1, 0, -1], [-0.006, 1, 0, 1]], [[0.006, -1, 1, -1], [0.006, 1, 1, 1]]], 50, 0.8); // edge of the glass
    }
    buildFish(mesh, s, look, false);
    for (const f of s.pellets) mesh.dot(f.x, f.y, 0.026, 40, 1);
    for (const b of s.bubbles) mesh.dot(b.x, b.y, b.r * 1.5, 41, 0.9);
    this.drawMesh(s, look, 1);
  }

  private paintVeil(look: VeilLook) {
    const { gl, canvas, clock, aspect } = this;
    const { paper, cloth, ink, indices } = this.veil;
    const scene = this.targets!.scene;
    const loop = !!this.recording;
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.frame);
    gl.viewport(0, 0, scene.w, scene.h);
    gl.useProgram(paper.program);
    const turn = rate(0.17, loop) * clock || (loop ? (Math.PI * 2 * clock) / VEIL_LOOP_SECONDS : 0);
    gl.uniform1f(paper.at('asp'), aspect);
    gl.uniform2f(paper.at('turn'), Math.cos(turn), Math.sin(turn));
    gl.uniform3fv(paper.at('top'), rgb(look.paper[0]));
    gl.uniform3fv(paper.at('bottom'), rgb(look.paper[1]));
    gl.uniform3fv(paper.at('tint'), rgb(look.paper[2]));
    this.drawQuad();

    this.poses.forEach((pose, i) => pose.update(clock, look, i, aspect, loop));
    const order = this.poses.map((_, i) => i).sort((a, b) => this.poses[a].depth - this.poses[b].depth);
    gl.useProgram(cloth.program);
    gl.uniform1f(cloth.at('asp'), aspect);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertices);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const i of order) {
      const fish = look.fish[i];
      gl.bufferData(gl.ARRAY_BUFFER, this.poses[i].data, gl.DYNAMIC_DRAW);
      for (let k = 0; k < 3; k++) {
        gl.enableVertexAttribArray(k);
        gl.vertexAttribPointer(k, 3, gl.FLOAT, false, VEIL_STRIDE * 4, k * 12);
      }
      const colors: Record<string, string> = { cBody: fish.body, cBelly: fish.belly, cRoot: fish.root, cMid: fish.mid, cEdge: fish.edge, cSheen: fish.sheen };
      for (const [name, value] of Object.entries(colors)) gl.uniform3fv(cloth.at(name), rgb(value));
      gl.uniform1f(cloth.at('seed'), look.seed + i * 7);
      gl.uniform1f(cloth.at('gloss'), fish.gloss);
      gl.drawElements(gl.TRIANGLES, VEIL_INDICES.length, gl.UNSIGNED_SHORT, 0);
    }
    gl.disable(gl.BLEND);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(ink.program);
    this.bind(0, scene.texture, ink, 'scene');
    this.bind(1, this.atlas, ink, 'atlas');
    gl.uniform2f(ink.at('res'), canvas.width, canvas.height);
    gl.uniform2f(ink.at('cell'), ...this.cell);
    gl.uniform1f(ink.at('n'), this.ramp + EDGES.length);
    gl.uniform1f(ink.at('ramp'), this.ramp);
    gl.uniform1f(ink.at('light'), this.light);
    this.drawQuad();
  }

  private paint(s: TankState, ghost: TankState | null, blend: number) {
    const { gl, targets, canvas, look } = this;
    if (!targets || gl.isContextLost()) return;
    if (look.scene === 'veil') {
      this.paintVeil(look);
      return;
    }
    const { scene, blurA, blurB } = targets;
    this.drawScene(s, look, scene);

    const { blur, glyphs } = this.programs;
    if (ghost && blend > 0) {
      this.drawScene(ghost, look, targets.ghost);
      gl.bindFramebuffer(gl.FRAMEBUFFER, scene.frame);
      gl.useProgram(blur.program); // with no offset it is a plain copy
      gl.uniform2f(blur.at('d'), 0, 0);
      this.bind(0, targets.ghost.texture, blur, 'tx');
      gl.enable(gl.BLEND);
      gl.blendColor(0, 0, 0, blend);
      gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
      this.drawQuad();
      gl.disable(gl.BLEND);
    }

    gl.useProgram(blur.program);
    gl.viewport(0, 0, blurA.w, blurA.h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, blurA.frame);
    this.bind(0, scene.texture, blur, 'tx');
    gl.uniform2f(blur.at('d'), 1.4 / blurA.w, 0);
    this.drawQuad();
    gl.bindFramebuffer(gl.FRAMEBUFFER, blurB.frame);
    this.bind(0, blurA.texture, blur, 'tx');
    gl.uniform2f(blur.at('d'), 0, 1.4 / blurA.h);
    this.drawQuad();

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(glyphs.program);
    this.bind(0, scene.texture, glyphs, 'scene');
    this.bind(1, blurB.texture, glyphs, 'bloom');
    this.bind(2, this.atlas, glyphs, 'atlas');
    gl.uniform2f(glyphs.at('res'), canvas.width, canvas.height);
    gl.uniform2f(glyphs.at('cell'), ...this.cell);
    gl.uniform1f(glyphs.at('asp'), this.aspect);
    gl.uniform1f(glyphs.at('n'), this.ramp + EDGES.length);
    gl.uniform1f(glyphs.at('ramp'), this.ramp);
    const ripples = new Float32Array(12).fill(9);
    s.ripples.forEach((r, i) => ripples.set([r.x, r.y, r.age], i * 3));
    gl.uniform3fv(glyphs.at('rip'), ripples);
    this.drawQuad();
  }
}
