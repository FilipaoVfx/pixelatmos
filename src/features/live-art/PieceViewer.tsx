import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { artPath, PIECES, playerUrl } from '../../data/live-art';
import { livePath } from '../../data/bettas';
import { pulse } from '../../lib/pulse';
import { track } from '../../lib/track';

/** What the players in public/players/ expose; the same calls Lively Wallpaper makes. */
interface Player extends Window {
  livelyPropertyListener?: (name: string, value: number | boolean) => void;
  livelyWallpaperPlaybackChanged?: (json: string) => void;
}

const FORMATS = {
  desktop: { label: 'Desktop', still: [3840, 2160], clip: [1920, 1080] },
  phone: { label: 'Phone', still: [1440, 3120], clip: [1080, 1920] },
} as const;
type Format = keyof typeof FORMATS;
const CLIP_SECONDS = 20;
const CLIP_TYPES = ['video/mp4;codecs=avc1.640033', 'video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
/** Resizing restarts the water and the light, so they need time to build up again. */
const SETTLE_MS = 6000;

const button =
  'min-h-[44px] touch-manipulation border-2 px-3 py-2 font-brutal text-xs font-black uppercase tracking-wide transition-colors disabled:cursor-default disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';
const idle = 'border-white/20 text-gray-200 hover:border-brutal-neon-cyan';
const active = 'border-brutal-neon-cyan bg-brutal-neon-cyan/15 text-white';
const primary = 'border-black bg-brutal-neon-cyan text-black shadow-brutal-sm hover:bg-white';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 20_000);
}

/**
 * Reads the player's canvas. On screens faster than 60 Hz the player skips some
 * frames, and a canvas read on a skipped frame is blank, so wait for a drawn one.
 */
function readFrame(frame: Window, canvas: HTMLCanvasElement): Promise<Blob> {
  const probe = Object.assign(document.createElement('canvas'), { width: 16, height: 16 }).getContext('2d', { willReadFrequently: true })!;
  return new Promise((resolve, reject) => {
    let tries = 0;
    const attempt = () => {
      probe.drawImage(canvas, 0, 0, 16, 16);
      const drawn = probe.getImageData(0, 0, 16, 16).data.some((v, i) => i % 4 !== 3 && v > 0);
      if (drawn) canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('empty'))), 'image/png');
      else if (++tries < 120) frame.requestAnimationFrame(attempt);
      else reject(new Error('blank'));
    };
    frame.requestAnimationFrame(attempt);
  });
}

export function PieceViewer({ slug }: { slug: string }) {
  const piece = PIECES.find((p) => p.slug === slug)!;
  const boxRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [supported, setSupported] = useState(true);
  const [choice, setChoice] = useState<Record<string, number>>({});
  const [format, setFormat] = useState<Format>('desktop');
  const [playing, setPlaying] = useState(true);
  const [working, setWorking] = useState<'still' | 'clip' | null>(null);
  const [message, setMessage] = useState('');
  // Options change live inside the player, so its address must not change with them.
  const src = useMemo(() => playerUrl(piece, '', { fps: 60 }), [piece]);

  const player = () => frameRef.current?.contentWindow as Player | null | undefined;
  const pausePlayer = useCallback((paused: boolean) => {
    (frameRef.current?.contentWindow as Player | null)?.livelyWallpaperPlaybackChanged?.(JSON.stringify({ IsPaused: paused }));
  }, []);

  useEffect(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) {
      setSupported(false);
      return;
    }
    if (window.matchMedia('(orientation: portrait)').matches) setFormat('phone');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const timer = setTimeout(() => setPlaying(false), 2500); // long enough to show a picture
      return () => clearTimeout(timer);
    }
  }, []);

  // Rest while paused or off screen.
  useEffect(() => {
    if (!boxRef.current) return;
    let visible = true;
    const apply = () => pausePlayer(!working && (!playing || !visible));
    const watcher = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      apply();
    });
    watcher.observe(boxRef.current);
    apply();
    return () => watcher.disconnect();
  }, [playing, working, pausePlayer, supported]);

  if (!supported) {
    return (
      <figure>
        <img src={artPath(slug, 'webp')} alt={`${piece.name}: ${piece.summary}`} width="1280" height="720" className="w-full border-2 border-black" />
        <figcaption role="alert" className="mt-3 font-mono text-sm text-gray-200">
          The moving version needs WebGL2, which is off or missing in this browser. Open it in a current version of Chrome, Edge, Firefox or Safari.
        </figcaption>
      </figure>
    );
  }

  const choose = (key: string, name: string, index: number) => {
    setChoice((c) => ({ ...c, [key]: index }));
    player()?.livelyPropertyListener?.(name, index);
    if (key === 'style') pulse(slug, index ? 'classic' : 'silk');
    setMessage('');
  };

  const liveUrl = () => {
    const query = new URLSearchParams();
    for (const o of piece.options) if (choice[o.key]) query.set(o.key, o.values[choice[o.key]].id);
    const text = query.toString();
    return `${window.location.origin}${livePath(slug)}${text ? `?${text}` : ''}`;
  };

  const fullscreen = async () => {
    track('live_fullscreen', slug);
    try {
      if (!boxRef.current?.requestFullscreen) throw new Error('unavailable');
      await boxRef.current.requestFullscreen();
    } catch {
      window.location.href = liveUrl(); // iPhone has no full screen for pages
    }
  };

  const copyLink = async () => {
    const url = liveUrl();
    try {
      await navigator.clipboard.writeText(url);
      setMessage('Link copied. Paste it into Lively Wallpaper or any app that accepts a web page.');
      track('live_copy_link', slug);
    } catch {
      setMessage(url);
    }
  };

  /** Gives the player an exact pixel size for as long as `job` runs. */
  const atSize = async <T,>([w, h]: readonly [number, number], job: (canvas: HTMLCanvasElement) => Promise<T>): Promise<T> => {
    const frame = frameRef.current!;
    const density = Math.min(2, window.devicePixelRatio || 1);
    Object.assign(frame.style, { width: `${w / density}px`, height: `${h / density}px` });
    try {
      await wait(SETTLE_MS);
      const canvas = frame.contentDocument?.querySelector('canvas');
      if (!canvas) throw new Error('Player not ready');
      return await job(canvas);
    } finally {
      Object.assign(frame.style, { width: '100%', height: '100%' });
    }
  };

  const saveStill = async () => {
    setWorking('still');
    setMessage('Preparing the picture. This takes a few seconds.');
    try {
      const size = FORMATS[format].still;
      const blob = await atSize(size, (canvas) => readFrame(player()!, canvas));
      const real = await createImageBitmap(blob);
      download(blob, `${slug}-${real.width}x${real.height}.png`);
      setMessage(`Saved a ${real.width} × ${real.height} picture.`);
      track('live_still', slug);
    } catch {
      setMessage('The picture could not be created. Try again.');
    } finally {
      setWorking(null);
    }
  };

  const recordClip = async () => {
    const type = typeof MediaRecorder === 'undefined' ? undefined : CLIP_TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    if (!type) {
      setMessage('This browser cannot record video. Try Chrome, Edge or a recent Safari.');
      return;
    }
    setWorking('clip');
    setMessage(`Getting ready, then recording ${CLIP_SECONDS} seconds. Keep this page open.`);
    try {
      const blob = await atSize(FORMATS[format].clip, async (canvas) => {
        const stream = canvas.captureStream(30);
        const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 12e6 });
        const parts: Blob[] = [];
        recorder.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
        const stopped = new Promise((r) => { recorder.onstop = r; });
        const leave = () => { if (document.hidden && recorder.state !== 'inactive') recorder.stop(); };
        document.addEventListener('visibilitychange', leave);
        const started = performance.now();
        recorder.start();
        await Promise.race([wait(CLIP_SECONDS * 1000), stopped]);
        document.removeEventListener('visibilitychange', leave);
        if (recorder.state !== 'inactive') recorder.stop();
        await stopped;
        stream.getTracks().forEach((t) => t.stop());
        if (performance.now() - started < CLIP_SECONDS * 900) throw new Error('left');
        return new Blob(parts, { type: type.split(';')[0] });
      });
      const extension = type.includes('mp4') ? 'mp4' : 'webm';
      download(blob, `${slug}-${format}.${extension}`);
      setMessage(`Saved a ${CLIP_SECONDS} second clip: ${(blob.size / 1048576).toFixed(1)} MB, ${extension.toUpperCase()}.`);
      track('live_clip', slug);
    } catch (e) {
      setMessage(e instanceof Error && e.message === 'left' ? 'Recording stopped because you left the page. Record again.' : 'Recording failed. Try again.');
    } finally {
      setWorking(null);
    }
  };

  const busy = !!working;
  return (
    <div>
      <div ref={boxRef} className="aspect-[4/5] w-full overflow-hidden border-2 border-black bg-black shadow-brutal md:aspect-video">
        <iframe ref={frameRef} src={src} title={`${piece.name}. ${piece.summary}`} tabIndex={-1} className={`block h-full w-full max-w-none border-0 ${piece.pointer ? 'pointer-events-none [@media(hover:hover)]:pointer-events-auto' : 'pointer-events-none'}`} />
      </div>
      <p className="mt-3 font-mono text-[12px] text-gray-400">{piece.pointer ? 'On a computer, move your pointer to turn the light.' : 'Nothing to press. Go full screen and let it play.'}</p>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          {piece.options.map((o) => (
            <div key={o.key} role="group" aria-label={o.label}>
              <p className="mb-2 font-brutal text-xs font-black uppercase tracking-wide text-white">{o.label}</p>
              <div className="grid grid-cols-2 gap-2">
                {o.values.map((v, i) => (
                  <button key={v.id} type="button" disabled={busy} aria-pressed={(choice[o.key] ?? 0) === i} onClick={() => choose(o.key, o.player, i)} className={`${button} ${(choice[o.key] ?? 0) === i ? active : idle}`}>
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={fullscreen} disabled={busy} className={`${button} ${primary}`}>Full screen</button>
            <button type="button" onClick={() => setPlaying(!playing)} disabled={busy} className={`${button} ${idle}`}>{playing ? 'Pause' : 'Play'}</button>
          </div>
          <button type="button" onClick={copyLink} disabled={busy} className={`${button} ${idle}`}>Copy live wallpaper link</button>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Download size">
            {(Object.keys(FORMATS) as Format[]).map((key) => (
              <button key={key} type="button" aria-pressed={format === key} disabled={busy} onClick={() => setFormat(key)} className={`${button} ${format === key ? active : idle}`}>{FORMATS[key].label}</button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={saveStill} disabled={busy} className={`${button} ${idle}`}>{working === 'still' ? 'Saving…' : 'Save picture'}</button>
            <button type="button" onClick={recordClip} disabled={busy} className={`${button} ${idle}`}>{working === 'clip' ? 'Recording…' : 'Record clip'}</button>
          </div>
        </div>
      </div>
      <p role="status" className="mt-3 min-h-[1.5em] break-words font-mono text-[12px] leading-relaxed text-gray-300">{message}</p>
    </div>
  );
}
