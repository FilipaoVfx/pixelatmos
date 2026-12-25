/**
 * Writes an MP4 from already encoded H.264 pictures and, if there is any, AAC sound.
 * Small on purpose: one video track, one optional audio track, no B-frames.
 */
export interface Sample {
  data: Uint8Array;
  key?: boolean;
}
export interface Track {
  samples: Sample[];
  /** avcC box contents for video, AudioSpecificConfig for sound. */
  config: Uint8Array;
}

type Part = string | number[] | Uint8Array;
const ascii = new TextEncoder();

function join(...parts: Part[]): Uint8Array {
  const list = parts.map((p) => (typeof p === 'string' ? ascii.encode(p) : p instanceof Uint8Array ? p : Uint8Array.from(p)));
  const out = new Uint8Array(list.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of list) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
const numbers = (bytes: 2 | 4) => (...values: number[]) => {
  const out = new Uint8Array(values.length * bytes);
  const view = new DataView(out.buffer);
  values.forEach((v, i) => (bytes === 4 ? view.setUint32(i * 4, v >>> 0) : view.setUint16(i * 2, v)));
  return out;
};
const u32 = numbers(4);
const u16 = numbers(2);
const box = (type: string, ...parts: Part[]) => {
  const body = join(...parts);
  return join(u32(body.length + 8), type, body);
};
const full = (type: string, flags: number, ...parts: Part[]) => box(type, u32(flags), ...parts);
const MATRIX = u32(65536, 0, 0, 0, 65536, 0, 0, 0, 0x40000000);
const AAC_FRAME = 1024;

export function mux(video: Track, size: [number, number], fps: number, audio: Track | null, sampleRate: number): Blob {
  const [w, h] = size;
  const scale = fps * 1000;
  const total = Math.round((video.samples.length / fps) * 1000);
  const ftyp = box('ftyp', 'isom', u32(512), 'isomiso2avc1mp41');

  // Half a second of pictures, then the sound that goes with it, so players can stream it.
  const chunks: { kind: 0 | 1; samples: Sample[] }[] = [];
  const step = Math.max(1, Math.round(fps / 2));
  let a = 0;
  for (let v = 0; v < video.samples.length; v += step) {
    chunks.push({ kind: 0, samples: video.samples.slice(v, v + step) });
    if (!audio) continue;
    const last = v + step >= video.samples.length;
    const until = last ? audio.samples.length : Math.min(audio.samples.length, Math.ceil((((v + step) / fps) * sampleRate) / AAC_FRAME));
    if (until > a) chunks.push({ kind: 1, samples: audio.samples.slice(a, until) });
    a = Math.max(a, until);
  }

  const build = (base: number) => {
    const offsets: [number[], number[]] = [[], []];
    const sizes: [number[], number[]] = [[], []];
    let at = base;
    for (const c of chunks) {
      offsets[c.kind].push(at);
      sizes[c.kind].push(c.samples.length);
      for (const s of c.samples) at += s.data.length;
    }
    const trak = (kind: 0 | 1, samples: Sample[], ticks: number, delta: number, entry: Uint8Array) => {
      const picture = kind === 0;
      const runs: number[] = [];
      sizes[kind].forEach((n, i) => { if (!i || n !== sizes[kind][i - 1]) runs.push(i + 1, n, 1); });
      const keys = samples.flatMap((s, i) => (s.key ? [i + 1] : []));
      return box('trak',
        full('tkhd', 3, u32(0, 0, kind + 1, 0, total, 0, 0), u16(0, 0, picture ? 0 : 256, 0), MATRIX, u32(picture ? w << 16 : 0, picture ? h << 16 : 0)),
        box('mdia',
          full('mdhd', 0, u32(0, 0, ticks, samples.length * delta), u16(0x55c4, 0)),
          full('hdlr', 0, u32(0), picture ? 'vide' : 'soun', u32(0, 0, 0), picture ? 'Video\0' : 'Audio\0'),
          box('minf',
            picture ? full('vmhd', 1, u16(0, 0, 0, 0)) : full('smhd', 0, u32(0)),
            box('dinf', full('dref', 0, u32(1), full('url ', 1))),
            box('stbl',
              full('stsd', 0, u32(1), entry),
              full('stts', 0, u32(1, samples.length, delta)),
              ...(picture ? [full('stss', 0, u32(keys.length, ...keys))] : []),
              full('stsc', 0, u32(runs.length / 3, ...runs)),
              full('stsz', 0, u32(0, samples.length, ...samples.map((s) => s.data.length))),
              full('stco', 0, u32(offsets[kind].length, ...offsets[kind]))))));
    };
    const avc1 = box('avc1', u32(0), u16(0, 1), u32(0, 0, 0, 0), u16(w, h), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(24, 65535), box('avcC', video.config), box('colr', 'nclx', u16(1, 1, 1), [0]));
    const tracks = [trak(0, video.samples, scale, 1000, avc1)];
    if (audio) {
      const n = audio.config.length;
      const esds = full('esds', 0, [3, 23 + n, 0, 2, 0, 4, 15 + n, 0x40, 0x15, 0, 0, 0], u32(192000, 192000), [5, n], audio.config, [6, 1, 2]);
      tracks.push(trak(1, audio.samples, sampleRate, AAC_FRAME, box('mp4a', u32(0), u16(0, 1), u32(0, 0), u16(2, 16, 0, 0), u32(sampleRate * 65536), esds)));
    }
    return box('moov', full('mvhd', 0, u32(0, 0, 1000, total, 65536), u16(256, 0), u32(0, 0), MATRIX, u32(0, 0, 0, 0, 0, 0, 3)), ...tracks);
  };
  const head = ftyp.length + build(0).length + 8;
  const data = chunks.flatMap((c) => c.samples.map((s) => s.data));
  return new Blob([ftyp, build(head), u32(8 + data.reduce((n, d) => n + d.length, 0)), 'mdat', ...data] as BlobPart[], { type: 'video/mp4' });
}
