import { describe, expect, it } from 'vitest';
import { mux } from './mux';
import { columnsFor, frameFor, revealAt, symbols } from './timeline';

const read = (b: Blob) => new Promise<Uint8Array>((done) => {
  const r = new FileReader();
  r.onload = () => done(new Uint8Array(r.result as ArrayBuffer));
  r.readAsArrayBuffer(b);
});
/** Walks the boxes of an MP4, entering the ones that hold others. */
function boxes(d: Uint8Array, from = 0, to = d.length, out: Record<string, number[]> = {}) {
  const v = new DataView(d.buffer, d.byteOffset);
  for (let at = from; at < to;) {
    const size = v.getUint32(at);
    const type = String.fromCharCode(...d.subarray(at + 4, at + 8));
    (out[type] ??= []).push(at);
    if (['moov', 'trak', 'mdia', 'minf', 'stbl'].includes(type)) boxes(d, at + 8, at + size, out);
    if (size < 8) throw new Error(`bad box ${type}`);
    at += size;
  }
  return out;
}

describe('frames', () => {
  it('keep the shape of the video and stay within Full HD', () => {
    expect(frameFor(1280, 720)).toEqual([1920, 1080]);
    expect(frameFor(720, 1280)).toEqual([1080, 1920]);
    expect(frameFor(1000, 1000)).toEqual([1080, 1080]);
    expect(frameFor(3840, 1600)).toEqual([1920, 800]);
  });
  it('keep letters the same size in any shape', () => {
    expect(columnsFor('small', 1080)).toBe(120);
    expect(1920 / columnsFor('small', 1920)).toBeCloseTo(9, 1);
  });
  it('start as the original and end as characters', () => {
    expect(symbols(120, revealAt(0), 1080, 1920)).toBe(0);
    expect(symbols(120, revealAt(2), 1080, 1920)).toBe(120 * 128);
  });
});

describe('mp4', () => {
  const picture = (n: number) => Array.from({ length: n }, (_, i) => ({ data: Uint8Array.of(7, i), key: i % 60 === 0 }));
  it('points every chunk at its own data', async () => {
    const d = await read(mux({ samples: picture(75), config: Uint8Array.of(1) }, [1920, 1080], 30, { samples: Array.from({ length: 118 }, () => ({ data: Uint8Array.of(9) })), config: Uint8Array.of(17, 144) }, 48000));
    const b = boxes(d);
    const v = new DataView(d.buffer);
    expect(b.trak).toHaveLength(2);
    b.stco.forEach((at, track) => {
      const n = v.getUint32(at + 12);
      for (let i = 0; i < n; i++) expect(d[v.getUint32(at + 16 + i * 4)]).toBe(track ? 9 : 7);
    });
  });
  it('has a single track when the video is silent', async () => {
    const b = boxes(await read(mux({ samples: picture(10), config: Uint8Array.of(1) }, [1080, 1920], 30, null, 48000)));
    expect(b.trak).toHaveLength(1);
    expect(b.smhd).toBeUndefined();
  });
});
