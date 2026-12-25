import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { artPath, PIECES, playerUrl } from '../../data/live-art';
import { livePath } from '../../data/bettas';
import { pulse } from '../../lib/pulse';
import { track } from '../../lib/track';
import { Choice } from '../../components/tool/controls';
import { FORMATS, UsePiece, type Format } from './UsePiece';

/** What the players in public/players/ expose; the same calls Lively Wallpaper makes. */
interface Player extends Window {
  livelyPropertyListener?: (name: string, value: number | boolean) => void;
  livelyWallpaperPlaybackChanged?: (json: string) => void;
}

const CLIP_SECONDS = 20;
const CLIP_TYPES = ['video/mp4;codecs=avc1.640033', 'video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
/** Resizing restarts the water and the light, so they need time to build up again. */
const SETTLE_MS = 6000;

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

  const saveStill = async (format: Format) => {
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

  const recordClip = async (format: Format) => {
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

  return (
    <div>
      <div ref={boxRef} className="aspect-[4/5] w-full overflow-hidden rounded-[3px] border-2 border-[#34344a] bg-black md:aspect-auto md:h-[clamp(380px,64vh,740px)]">
        <iframe ref={frameRef} src={src} title={`${piece.name}. ${piece.summary}`} tabIndex={-1} className={`block h-full w-full max-w-none border-0 ${piece.pointer ? 'pointer-events-none [@media(hover:hover)]:pointer-events-auto' : 'pointer-events-none'}`} />
      </div>
      <UsePiece
        slug={slug} busy={!!working} playing={playing} seconds={CLIP_SECONDS} message={message}
        hint={piece.pointer ? 'On a computer, move your pointer to turn the light.' : 'Nothing to press. Go full screen and let it play.'}
        onPlay={() => setPlaying(!playing)} onFull={fullscreen} onCopy={copyLink} onStill={saveStill} onClip={recordClip}
      >
        {piece.options.map((o) => (
          <Choice key={o.key} label={o.label} value={choice[o.key] ?? 0} disabled={!!working} options={o.values.map((v, i) => ({ id: i, name: v.label }))} onChange={(i) => choose(o.key, o.player, i)} />
        ))}
      </UsePiece>
    </div>
  );
}
