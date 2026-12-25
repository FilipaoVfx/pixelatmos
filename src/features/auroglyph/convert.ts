import type { AuroglyphEngine, Clip } from './engine';
import { RecordingCancelled, RecordingUnsupported } from './engine';
import { mux, type Sample } from './mux';

/**
 * Turns a whole video into characters: its full length, its shape and its sound.
 * Where the browser can encode by itself, every picture is drawn and written one by
 * one, so a slow device takes longer but never drops a frame. Elsewhere the video is
 * played once and recorded.
 */
export const FPS = 30;
export const MAX_SECONDS = 180;
const RATE = 48000;

export interface Conversion extends Clip {
  seconds: number;
  sound: boolean;
}
interface Job {
  engine: AuroglyphEngine;
  video: HTMLVideoElement;
  file: Blob;
  signal: AbortSignal;
  /** 0..1 */
  onProgress: (done: number) => void;
}

const copy = (chunk: EncodedVideoChunk | EncodedAudioChunk) => {
  const data = new Uint8Array(chunk.byteLength);
  chunk.copyTo(data);
  return data;
};
const bytes = (d: AllowSharedBufferSource) => (ArrayBuffer.isView(d) ? new Uint8Array(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength)) : new Uint8Array((d as ArrayBuffer).slice(0)));
const stop = (signal: AbortSignal) => { if (signal.aborted) throw new RecordingCancelled(); };

export function seek(video: HTMLVideoElement, time: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const done = () => { clearTimeout(timer); video.removeEventListener('seeked', done); resolve(); };
    const timer = setTimeout(() => { video.removeEventListener('seeked', done); reject(new Error('The video stopped responding')); }, 10_000);
    video.addEventListener('seeked', done);
    video.currentTime = time;
  });
}

/** The sound of the file as plain samples, or null when it has none. */
async function readSound(file: Blob): Promise<AudioBuffer | null> {
  try {
    const sound = await new OfflineAudioContext(2, RATE, RATE).decodeAudioData(await file.arrayBuffer());
    return sound.length && sound.duration > 0.05 ? sound : null;
  } catch {
    return null; // no audio track, or one this browser cannot read
  }
}

async function encodeSound(sound: AudioBuffer, seconds: number, signal: AbortSignal) {
  const samples: Sample[] = [];
  let config: Uint8Array | undefined;
  let failure: unknown;
  const encoder = new AudioEncoder({
    output: (chunk, meta) => {
      if (meta?.decoderConfig?.description) config = bytes(meta.decoderConfig.description);
      samples.push({ data: copy(chunk) });
    },
    error: (e) => { failure = e; },
  });
  encoder.configure({ codec: 'mp4a.40.2', sampleRate: RATE, numberOfChannels: 2, bitrate: 160_000 });
  const total = Math.min(sound.length, Math.round(seconds * RATE));
  const left = sound.getChannelData(0);
  const right = sound.numberOfChannels > 1 ? sound.getChannelData(1) : left;
  for (let at = 0; at < total; at += RATE / 10) {
    stop(signal);
    const n = Math.min(RATE / 10, total - at);
    const data = new Float32Array(n * 2);
    data.set(left.subarray(at, at + n), 0);
    data.set(right.subarray(at, at + n), n);
    const piece = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((at / RATE) * 1e6), data });
    encoder.encode(piece);
    piece.close();
    if (encoder.encodeQueueSize > 50) await new Promise((r) => setTimeout(r, 4));
  }
  await encoder.flush();
  encoder.close();
  if (failure || !config) throw failure ?? new Error('The sound could not be written');
  return { samples, config };
}

async function videoConfig(width: number, height: number): Promise<VideoEncoderConfig | null> {
  if (typeof VideoEncoder === 'undefined') return null;
  for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42002a']) {
    const config: VideoEncoderConfig = { codec, width, height, framerate: FPS, bitrate: 12e6, avc: { format: 'avc' }, latencyMode: 'quality' };
    try {
      if ((await VideoEncoder.isConfigSupported(config)).supported) return config;
    } catch { /* try the next profile */ }
  }
  return null;
}
async function canWriteSound() {
  try {
    return typeof AudioEncoder !== 'undefined' && !!(await AudioEncoder.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: RATE, numberOfChannels: 2, bitrate: 160_000 })).supported;
  } catch {
    return false;
  }
}

async function frameByFrame({ engine, video, signal, onProgress }: Job, seconds: number, sound: AudioBuffer | null, config: VideoEncoderConfig): Promise<Conversion> {
  const samples: Sample[] = [];
  let description: Uint8Array | undefined;
  let failure: unknown;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      if (meta?.decoderConfig?.description) description = bytes(meta.decoderConfig.description);
      samples.push({ data: copy(chunk), key: chunk.type === 'key' });
    },
    error: (e) => { failure = e; },
  });
  try {
    encoder.configure(config);
    const audio = sound ? await encodeSound(sound, seconds, signal) : null;
    const frames = Math.max(1, Math.floor(seconds * FPS));
    for (let i = 0; i < frames; i++) {
      stop(signal);
      await seek(video, Math.min((i + 0.5) / FPS, video.duration - 0.001));
      const picture = new VideoFrame(engine.drawWhole(i / FPS, seconds, i % 3 === 0), { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
      encoder.encode(picture, { keyFrame: i % (FPS * 2) === 0 });
      picture.close();
      while (encoder.encodeQueueSize > 4) await new Promise((r) => setTimeout(r, 2));
      if (failure) throw failure;
      onProgress((i + 1) / frames);
    }
    await encoder.flush();
    if (failure || !description) throw failure ?? new Error('The video could not be written');
    return { blob: mux({ samples, config: description }, [config.width, config.height], FPS, audio, RATE), extension: 'mp4', seconds: frames / FPS, sound: !!audio };
  } finally {
    if (encoder.state !== 'closed') encoder.close();
  }
}

const TYPES = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];

async function asItPlays({ engine, video, signal, onProgress }: Job, seconds: number, withSound: boolean): Promise<Conversion> {
  const type = typeof MediaRecorder === 'undefined' ? undefined : TYPES.find((t) => MediaRecorder.isTypeSupported(t));
  const stream = type ? engine.stream(FPS) : null;
  if (!type || !stream) throw new RecordingUnsupported();
  let sounds: AudioContext | null = null;
  if (withSound) {
    // The sound goes into the file only, never to the speakers.
    sounds = new AudioContext();
    const out = sounds.createMediaStreamDestination();
    sounds.createMediaElementSource(video).connect(out);
    stream.addTrack(out.stream.getAudioTracks()[0]);
    video.muted = false;
  }
  const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 12e6 });
  const parts: Blob[] = [];
  recorder.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
  const ended = new Promise<void>((r) => { recorder.onstop = () => r(); });
  try {
    await seek(video, 0);
    engine.drawWhole(0, seconds, true);
    recorder.start(1000);
    await video.play();
    await new Promise<void>((resolve, reject) => {
      const next = () => {
        if (signal.aborted || document.hidden) return reject(new RecordingCancelled());
        engine.drawWhole(video.currentTime, seconds, true);
        onProgress(Math.min(1, video.currentTime / seconds));
        if (video.ended || video.currentTime >= seconds) return resolve();
        requestAnimationFrame(next);
      };
      next();
    });
  } finally {
    video.pause();
    if (recorder.state !== 'inactive') { recorder.stop(); await ended; }
    stream.getTracks().forEach((t) => t.stop());
    video.muted = true;
    void sounds?.close();
  }
  return { blob: new Blob(parts, { type: type.split(';')[0] }), extension: type.includes('mp4') ? 'mp4' : 'webm', seconds, sound: withSound };
}

export async function convertVideo(job: Job): Promise<Conversion> {
  const { engine, video, file, signal } = job;
  const seconds = Math.min(MAX_SECONDS, video.duration);
  if (!Number.isFinite(seconds) || seconds <= 0) throw new Error('This video does not say how long it is');
  let awake: WakeLockSentinel | null = null;
  void navigator.wakeLock?.request('screen').then((l) => { awake = l; }, () => {});
  const wasLooping = video.loop;
  video.pause();
  video.loop = false;
  const [width, height] = engine.beginWhole();
  try {
    const sound = await readSound(file);
    stop(signal);
    const config = await videoConfig(width, height);
    if (config && (!sound || (await canWriteSound()))) return await frameByFrame(job, seconds, sound, config);
    return await asItPlays(job, seconds, !!sound);
  } finally {
    engine.endWhole();
    video.loop = wasLooping;
    void (awake as WakeLockSentinel | null)?.release().catch(() => {});
  }
}
