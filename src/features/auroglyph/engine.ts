import { analyse, captionTop, CAPTION_HEIGHT, CAPTION_LOW, GRID_H, GRID_W, type Analysis } from './analyse';
import { GLYPH, MEDIA, VERTEX, WORD } from './shaders';
import { buildAtlas, FIELD_H, FIELD_W, wordField } from './text';
import { columnsAt, columnsFor, DURATION, FINAL_TIME, frameFor, HEIGHT, type Letters, revealAt, sweepAt, symbols, WIDTH } from './timeline';

export type Media = HTMLVideoElement | HTMLImageElement;
export interface Clip {
  blob: Blob;
  extension: 'mp4' | 'webm';
}
/** How photos and videos are framed, and whether a video keeps its whole length. */
export interface Framing {
  /** The picture's own shape instead of a vertical frame around the subject. */
  own: boolean;
  /** Follow the video from start to end instead of the 8 second loop. */
  whole: boolean;
  letters: Letters;
  /** Start a whole video as it is, then turn it into characters. */
  reveal: boolean;
  /** Fade the background of a whole video. The 8 second loop always does. */
  isolate: boolean;
}
export class RecordingCancelled extends Error {}
export class RecordingUnsupported extends Error {}

const ASCII = ' .·:-=+*coaeS%#8&@MW';
/** [output width, scene width]. Steps down only while a device stays under 25 fps. */
const LEVELS = [[1080, 270], [720, 270], [720, 180]] as const;
const CLIP_TYPES = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];

interface Program {
  use(): void;
  at(name: string): WebGLUniformLocation | null;
}

interface Resources {
  word: Program;
  media: Program;
  glyph: Program;
  source: WebGLTexture;
  target: WebGLFramebuffer;
  atlas: WebGLTexture;
  caption: WebGLTexture;
  picture: WebGLTexture;
  field: WebGLTexture;
  background: WebGLTexture;
  focus: WebGLTexture;
}

const mediaSize = (el: Media): [number, number] =>
  el instanceof HTMLVideoElement ? [el.readyState > 1 ? el.videoWidth : 0, el.videoHeight] : [el.naturalWidth, el.naturalHeight];

/** Draws the effect on a canvas, keeps the 8 second loop, and records it. */
export class AuroglyphEngine {
  /** Called after every frame with the loop position in seconds. */
  onFrame: (time: number) => void = () => {};
  /** Called when the frame changes shape. */
  onShape: (width: number, height: number) => void = () => {};

  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private res!: Resources;
  private time = 0;
  private playing = true;
  private visible = true;
  private dirty = true;
  private raf = 0;
  private last = 0;

  private word: string;
  private spell = false;
  private look = 0;
  private signature = true;
  private media: Media | null = null;
  private live = false;
  private lamp: [number, number] | null = null;
  private framing: Framing = { own: false, whole: false, letters: 'small', reveal: true, isolate: false };
  private frame: [number, number] = [WIDTH, HEIGHT];
  /** Set while a whole video is being converted: the clock belongs to the converter. */
  private converting: { at: number; seconds: number; look: boolean } | null = null;

  private glyphCount = 1;
  private level = 0;
  private slowFrames = 0;
  private sceneW = 270;
  private seen: Analysis | null = null;
  private seenAt = 0;
  private captionAt = CAPTION_LOW;
  private captionText = '';
  private previousTime = DURATION;
  private recording: { finish(): void; cancel(): void } | null = null;

  private probe: CanvasRenderingContext2D;
  private captionCtx: CanvasRenderingContext2D;
  private observer: IntersectionObserver;

  /** Throws when WebGL2 is not available. */
  constructor(canvas: HTMLCanvasElement, word: string) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
    if (!gl) throw new Error('WebGL2 is not available');
    this.canvas = canvas;
    this.gl = gl;
    this.word = word;
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    this.probe = this.context(GRID_W, GRID_H, true);
    this.captionCtx = this.context(WIDTH, CAPTION_HEIGHT, false);
    this.init();

    canvas.addEventListener('webglcontextlost', this.onLost);
    canvas.addEventListener('webglcontextrestored', this.onRestored);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.observer = new IntersectionObserver((entries) => {
      this.visible = entries[entries.length - 1].isIntersecting;
      this.dirty = true;
    });
    this.observer.observe(canvas);
    this.raf = requestAnimationFrame(this.tick);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.recording?.cancel();
    this.observer.disconnect();
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored);
    document.removeEventListener('visibilitychange', this.onVisibility);
  }

  setWord(word: string) {
    if (!word || word === this.word) return;
    this.word = word;
    this.uploadField();
    this.uploadAtlas();
    if (!this.media && this.playing && !this.recording) this.time = 1.5;
  }

  /** Write photos and video with the word itself, in reading order. */
  setSpell(spell: boolean) {
    this.spell = spell;
    this.uploadAtlas();
  }

  setMedia(media: Media | null, live: boolean) {
    this.media = media;
    this.live = live;
    this.seen = null;
    this.previousTime = DURATION;
    if (this.playing) this.time = 0;
    this.shape();
    this.uploadAtlas();
  }

  setFraming(framing: Framing) {
    this.framing = framing;
    this.shape();
    this.dirty = true;
  }

  /** Takes over the canvas for a conversion and returns the size of its pictures. */
  beginWhole(): [number, number] {
    this.converting = { at: 0, seconds: 0, look: true };
    this.level = 0;
    this.sceneW = LEVELS[0][1];
    this.seen = null;
    this.shape(true);
    return [...this.frame];
  }

  /** Draws the picture the video is showing as moment `at` of a video `seconds` long. */
  drawWhole(at: number, seconds: number, look: boolean): HTMLCanvasElement {
    this.converting = { at, seconds, look };
    this.draw();
    return this.canvas;
  }

  endWhole() {
    this.converting = null;
    this.seen = null;
    this.last = performance.now();
    this.dirty = true;
  }

  stream(fps: number): MediaStream | null {
    return 'captureStream' in this.canvas ? this.canvas.captureStream(fps) : null;
  }

  setLook(look: number) {
    this.look = look;
    this.dirty = true;
  }

  setSignature(on: boolean) {
    this.signature = on;
    this.dirty = true;
  }

  /** Lamp position in 0..1 canvas space, or null to let it orbit. */
  setLamp(point: { x: number; y: number } | null) {
    this.lamp = point && [(point.x * 2 - 1) * 1.25, (1 - point.y * 2) * 1.9];
    this.dirty = true;
  }

  setPlaying(playing: boolean) {
    this.playing = playing;
    this.dirty = true;
  }

  seek(time: number) {
    if (this.recording) return;
    this.time = time;
    this.dirty = true;
  }

  /** Redraw text once web fonts are ready. */
  refreshText() {
    this.captionText = '';
    this.uploadField();
  }

  /** A clean still of the finished effect, without the caption. */
  snapshot(): Promise<Blob> {
    const time = this.time;
    const { reveal } = this.framing;
    this.time = FINAL_TIME;
    this.framing = { ...this.framing, reveal: false };
    this.draw(false);
    const blob = new Promise<Blob>((resolve, reject) => {
      this.canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('The image could not be created'))), 'image/png');
    });
    this.time = time;
    this.framing = { ...this.framing, reveal };
    this.dirty = true;
    return blob;
  }

  /** Records one full loop in real time. */
  record(): Promise<Clip> {
    if (this.recording) return Promise.reject(new Error('Already recording'));
    const type = typeof MediaRecorder !== 'undefined' && 'captureStream' in this.canvas
      ? CLIP_TYPES.find((t) => MediaRecorder.isTypeSupported(t))
      : undefined;
    if (!type) return Promise.reject(new RecordingUnsupported());

    return new Promise<Clip>((resolve, reject) => {
      const stream = this.canvas.captureStream(30);
      const parts: Blob[] = [];
      let cancelled = false;
      const release = () => {
        stream.getTracks().forEach((t) => t.stop());
        this.recording = null;
      };
      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 16e6 });
      } catch {
        release();
        reject(new RecordingUnsupported());
        return;
      }
      const stop = () => {
        if (recorder.state !== 'inactive') recorder.stop();
      };
      recorder.ondataavailable = (e) => {
        if (e.data.size) parts.push(e.data);
      };
      recorder.onerror = () => {
        release();
        reject(new Error('Recording failed'));
      };
      recorder.onstop = () => {
        release();
        if (cancelled) reject(new RecordingCancelled());
        else if (!parts.length) reject(new Error('Recording was empty'));
        else resolve({ blob: new Blob(parts, { type: type.split(';')[0] }), extension: type.includes('mp4') ? 'mp4' : 'webm' });
      };
      this.recording = {
        finish: stop,
        cancel: () => {
          cancelled = true;
          stop();
        },
      };
      this.time = 0;
      this.draw();
      recorder.start();
    });
  }

  private tick = (now: number) => {
    if (this.converting) {
      this.raf = requestAnimationFrame(this.tick);
      return;
    }
    const ms = now - this.last;
    this.last = now;
    const run = !!this.recording || (this.playing && this.visible);
    if (run) {
      this.time += Math.min(ms / 1000, 0.1);
      if (this.time >= DURATION) {
        if (this.recording) {
          // Hold the last frame until the recorder has closed the file.
          this.time = DURATION - 0.001;
          this.draw();
          this.recording.finish();
        } else {
          this.time %= DURATION;
        }
      }
      if (!this.recording && ms < 500) this.pace(ms);
    }
    if (run || this.dirty) this.draw();
    this.raf = requestAnimationFrame(this.tick);
  };

  private onLost = (e: Event) => {
    e.preventDefault(); // allows the browser to restore it
    this.recording?.cancel();
  };

  private onRestored = () => this.init();

  private onVisibility = () => {
    if (document.hidden) this.recording?.cancel();
  };

  private context(width: number, height: number, read: boolean) {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    return c.getContext('2d', { willReadFrequently: read })!;
  }

  private pace(ms: number) {
    this.slowFrames = ms > 40 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 2);
    if (this.slowFrames < 30 || this.level >= LEVELS.length - 1) return;
    this.slowFrames = 0;
    this.sceneW = LEVELS[++this.level][1];
    this.shape(true);
  }

  /** Fits the canvas and the scene to the frame the current picture asks for. */
  private shape(force = false) {
    const [w, h] = this.media && this.framing.own ? mediaSize(this.media) : [0, 0];
    const next = w && h ? frameFor(w, h) : ([WIDTH, HEIGHT] as [number, number]);
    const same = next[0] === this.frame[0] && next[1] === this.frame[1];
    if (same && !force) return;
    this.frame = next;
    const k = LEVELS[this.level][0] / WIDTH;
    this.canvas.width = Math.round((next[0] * k) / 2) * 2;
    this.canvas.height = Math.round((next[1] * k) / 2) * 2;
    this.captionText = '';
    this.previousTime = DURATION;
    this.allocateSource();
    if (!same) this.onShape(...next);
  }

  /** Size of the scene texture the characters are read from. */
  private get scene(): [number, number] {
    const w = Math.round((this.sceneW * this.frame[0]) / WIDTH);
    return [w, Math.round((w * this.frame[1]) / this.frame[0])];
  }

  // --- GPU setup -----------------------------------------------------------

  private program(fragment: string): Program {
    const { gl } = this;
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
        throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader failed to compile');
      }
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      throw new Error(gl.getProgramInfoLog(program) ?? 'Program failed to link');
    }
    const cache = new Map<string, WebGLUniformLocation | null>();
    return {
      use: () => gl.useProgram(program),
      at: (name) => {
        if (!cache.has(name)) cache.set(name, gl.getUniformLocation(program, name));
        return cache.get(name)!;
      },
    };
  }

  private bind(unit: number, texture: WebGLTexture) {
    this.gl.activeTexture(this.gl.TEXTURE0 + unit);
    this.gl.bindTexture(this.gl.TEXTURE_2D, texture);
  }

  private texture(mipmaps: boolean): WebGLTexture {
    const { gl } = this;
    const t = gl.createTexture()!;
    this.bind(0, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    return t;
  }

  private init() {
    const { gl } = this;
    gl.bindVertexArray(gl.createVertexArray());
    this.res = {
      word: this.program(WORD),
      media: this.program(MEDIA),
      glyph: this.program(GLYPH),
      source: this.texture(true),
      target: gl.createFramebuffer()!,
      atlas: this.texture(true),
      caption: this.texture(false),
      picture: this.texture(true),
      field: this.texture(false),
      background: this.texture(false),
      focus: this.texture(false),
    };
    this.allocateSource();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.res.target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.res.source, 0);
    this.seen = null;
    this.captionText = '';
    this.uploadField();
    this.uploadAtlas();
  }

  private allocateSource() {
    const { gl } = this;
    this.bind(0, this.res.source);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, ...this.scene, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  private uploadField() {
    const { gl } = this;
    this.bind(0, this.res.field);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, FIELD_W, FIELD_H, 0, gl.RED, gl.FLOAT, wordField(this.word));
    this.dirty = true;
  }

  private get spelling() {
    return this.spell && !!this.media;
  }

  private uploadAtlas() {
    const { gl } = this;
    const plain = this.media ? ASCII : ` .·${this.word}`;
    const atlas = buildAtlas(this.spelling ? `${this.word}·` : plain, this.spelling);
    this.glyphCount = atlas.count;
    this.bind(0, this.res.atlas);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas.canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    this.dirty = true;
  }

  private uploadCaption(count: number) {
    const text = `${count.toLocaleString('en-US')} symbols`;
    if (text === this.captionText) return;
    this.captionText = text;
    const { gl, captionCtx: g } = this;
    g.clearRect(0, 0, WIDTH, CAPTION_HEIGHT);
    g.textAlign = 'center';
    g.lineJoin = 'round';
    g.strokeStyle = '#05050a';
    g.fillStyle = '#fff';
    const line = (value: string, font: string, stroke: number, y: number) => {
      g.font = font;
      g.lineWidth = stroke;
      g.strokeText(value, WIDTH / 2, y, 960);
      g.fillText(value, WIDTH / 2, y, 960);
    };
    line(text, '900 88px "Arial Black", Roboto, sans-serif', 18, 110);
    line('Auroglyph · pixelatmos.com', '700 40px Inter, "Segoe UI", Roboto, sans-serif', 12, 185);
    this.bind(0, this.res.caption);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, g.canvas);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }

  // --- Frame ---------------------------------------------------------------

  private drawMedia(el: Media, width: number, height: number) {
    const { gl, res } = this;
    this.bind(0, res.picture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el);
    gl.generateMipmap(gl.TEXTURE_2D);

    if (!this.seen || (this.converting ? this.converting.look : performance.now() - this.seenAt > 90)) {
      this.seenAt = performance.now();
      this.probe.drawImage(el, 0, 0, GRID_W, GRID_H);
      const seen = analyse(this.seen, this.probe.getImageData(0, 0, GRID_W, GRID_H).data, width / height, this.live);
      this.seen = seen;
      const edge = new Uint8Array(GRID_H * 8);
      for (let y = 0; y < GRID_H; y++) {
        for (let k = 0; k < 6; k++) edge[y * 8 + k + (k > 2 ? 1 : 0)] = seen.bg[y * 6 + k] * 255;
      }
      this.bind(3, res.background);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 2, GRID_H, 0, gl.RGBA, gl.UNSIGNED_BYTE, edge);
      this.bind(4, res.focus);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, GRID_W, GRID_H, 0, gl.RED, gl.UNSIGNED_BYTE, Uint8Array.from(seen.focus, (f) => f * 255));
    }
    const { conf, cropX, cropW, fill } = this.seen;
    this.bind(3, res.background);
    this.bind(4, res.focus);
    res.media.use();
    gl.uniform1i(res.media.at('S'), 0);
    gl.uniform1i(res.media.at('B'), 3);
    gl.uniform1i(res.media.at('G'), 4);
    gl.uniform1f(res.media.at('M'), this.live ? 1 : 0);
    gl.uniform1f(res.media.at('Q'), this.framing.whole && !this.framing.isolate ? 0 : conf);
    if (this.framing.own) gl.uniform3f(res.media.at('C'), 0.5, 1, 1);
    else gl.uniform3f(res.media.at('C'), cropX, cropW, cropW / fill);
  }

  private drawWord() {
    const { gl, res, time, lamp } = this;
    this.seen = null;
    this.bind(0, res.field);
    res.word.use();
    const a = (time * Math.PI) / 4; // one orbit per loop
    gl.uniform1i(res.word.at('S'), 0);
    gl.uniform1f(res.word.at('T'), time);
    gl.uniform3f(res.word.at('L'), lamp ? lamp[0] : 1.35 * Math.sin(a * 2), lamp ? lamp[1] : 0.3 + 1.1 * Math.cos(a), 1.15);
  }

  private draw(caption = true) {
    const { gl, res, framing } = this;
    this.dirty = false;
    if (gl.isContextLost()) return;
    if (framing.own) this.shape(); // a video tells its size only once it has loaded
    const [width, height] = this.frame;
    const scene = this.scene;
    const film = framing.whole && this.media instanceof HTMLVideoElement ? this.media : null;
    const time = film ? (this.converting?.at ?? film.currentTime) : this.time;
    const columns = film ? columnsFor(framing.letters, width) : Math.round((columnsAt(time) * width) / WIDTH);
    const sweep = film ? (framing.reveal ? revealAt(time) : 1.6) : sweepAt(time);

    gl.bindFramebuffer(gl.FRAMEBUFFER, res.target);
    gl.viewport(0, 0, ...scene);
    const [w, h] = this.media ? mediaSize(this.media) : [0, 0];
    if (this.media && w) this.drawMedia(this.media, w, h);
    else this.drawWord();
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.bind(0, res.source);
    gl.generateMipmap(gl.TEXTURE_2D);

    // The caption only moves when the loop restarts.
    const shrink = Math.min(1, width / WIDTH);
    if (framing.own) this.captionAt = height - (CAPTION_HEIGHT + 30) * shrink;
    else if (time < this.previousTime) this.captionAt = this.live ? CAPTION_LOW : captionTop(this.seen);
    this.previousTime = time;
    this.uploadCaption(symbols(columns, sweep, width, height));
    // In a whole video the signature waits for the last three seconds.
    const length = this.converting?.seconds || film?.duration || 0;
    const shown = film ? Math.max(0, Math.min(1, (time - Math.max(0, length - 3)) / 0.4)) : 1;

    const { glyph } = res;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    glyph.use();
    this.bind(0, res.source);
    this.bind(1, res.atlas);
    this.bind(2, res.caption);
    gl.uniform1i(glyph.at('S'), 0);
    gl.uniform1i(glyph.at('A'), 1);
    gl.uniform1i(glyph.at('O'), 2);
    gl.uniform2f(glyph.at('U'), width, height);
    gl.uniform1f(glyph.at('E'), shown);
    gl.uniform1f(glyph.at('C'), columns);
    gl.uniform1f(glyph.at('F'), sweep);
    gl.uniform1f(glyph.at('N'), this.glyphCount);
    gl.uniform1f(glyph.at('T'), time);
    gl.uniform1f(glyph.at('R'), width / scene[0]);
    gl.uniform1f(glyph.at('Q'), film && !framing.isolate ? 0 : (this.seen?.conf ?? 0));
    gl.uniform1f(glyph.at('Y'), caption && this.signature ? this.captionAt : height * 2);
    gl.uniform2f(glyph.at('V'), this.seen?.low ?? 0, this.seen?.high ?? 1);
    gl.uniform1i(glyph.at('W'), this.spelling ? 1 : 0);
    gl.uniform1i(glyph.at('K'), this.look);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.onFrame(time);
  }
}
