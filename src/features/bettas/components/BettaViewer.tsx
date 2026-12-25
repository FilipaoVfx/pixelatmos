import { useEffect, useRef, useState } from 'react';
import { BETTAS, isCalm, livePath } from '../../../data/bettas';
import { track } from '../../../lib/track';
import { BettaTank, cleanName, LoopCancelled, loopSeconds, LoopUnsupported } from '../engine';

interface Props {
  slug: string;
  /** Only the fish, filling the window: used as a live wallpaper. */
  bare?: boolean;
}

const FORMATS = {
  desktop: { label: 'Desktop', still: [3840, 2160], loop: [1920, 1080] },
  phone: { label: 'Phone', still: [1440, 3120], loop: [1080, 1920] },
} as const;
type Format = keyof typeof FORMATS;

const HOLD_MS = 240;

const button =
  'min-h-[44px] touch-manipulation border-2 px-3 py-2 font-brutal text-xs font-black uppercase tracking-wide transition-colors disabled:cursor-default disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';
const idle = 'border-white/20 text-gray-200 hover:border-brutal-neon-cyan';
const active = 'border-brutal-neon-cyan bg-brutal-neon-cyan/15 text-white';
const primary = 'border-black bg-brutal-neon-cyan text-black shadow-brutal-sm hover:bg-white';

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 20_000);
}

function nameFromHash(): string {
  try {
    return cleanName(decodeURIComponent(window.location.hash.slice(1)));
  } catch {
    return '';
  }
}

export function BettaViewer({ slug, bare = false }: Props) {
  const betta = BETTAS.find((b) => b.slug === slug)!;
  const calm = isCalm(betta);
  const seconds = loopSeconds(betta.look);
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tankRef = useRef<BettaTank | null>(null);
  const press = useRef<{ timer: number; start: number; x: number; y: number } | null>(null);
  const named = useRef(false);

  const [unsupported, setUnsupported] = useState(false);
  const [name, setName] = useState('');
  const [format, setFormat] = useState<Format>('desktop');
  const [playing, setPlaying] = useState(true);
  const [working, setWorking] = useState<'loop' | 'still' | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!canvasRef.current) return;
    let tank: BettaTank;
    try {
      tank = new BettaTank(canvasRef.current, betta.look);
    } catch (e) {
      console.error(e);
      setUnsupported(true);
      return;
    }
    tankRef.current = tank;
    const initial = nameFromHash();
    if (initial) setName(initial);
    if (window.matchMedia('(orientation: portrait)').matches) setFormat('phone');
    // On the live page the visitor has asked for motion by opening it as a wallpaper.
    if (!bare && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      tank.setPlaying(false);
      setPlaying(false);
    }
    return () => {
      tank.destroy();
      tankRef.current = null;
    };
  }, [betta, bare]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      tankRef.current?.setName(cleanName(name));
      if (!bare && name && !named.current) {
        named.current = true; // once per visit, never the name itself
        track('betta_name', slug);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [name, bare, slug]);

  const at = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  };
  const onMove = (e: React.PointerEvent) => {
    const p = at(e);
    tankRef.current?.lookAt(p.x, p.y);
  };
  const onDown = (e: React.PointerEvent) => {
    onMove(e);
    const p = at(e);
    press.current = { ...p, start: performance.now(), timer: window.setTimeout(() => tankRef.current?.setFlare(true), HOLD_MS) };
  };
  const onUp = (e: React.PointerEvent) => {
    const p = press.current;
    press.current = null;
    if (!p) return;
    clearTimeout(p.timer);
    tankRef.current?.setFlare(false);
    if (e.type === 'pointerup' && performance.now() - p.start < HOLD_MS) tankRef.current?.feed(p.x, p.y);
  };

  const canvas = (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={`${betta.name}, a live betta fish drawn with characters. ${betta.summary}`}
      {...(calm ? {} : {
        onPointerMove: onMove,
        onPointerDown: onDown,
        onPointerUp: onUp,
        onPointerCancel: onUp,
        onPointerLeave: onUp,
        onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
      })}
      className={`block h-full w-full ${calm ? '' : 'cursor-crosshair'}`}
      style={{ touchAction: bare ? 'none' : 'pan-y' }}
    />
  );

  if (unsupported) {
    return (
      <p role="alert" className="m-4 border-2 border-brutal-neon-pink p-5 font-mono text-sm text-gray-200">
        This piece needs WebGL, which is off or missing in this browser. Open it in a current version of Chrome, Edge, Firefox or Safari.
      </p>
    );
  }
  if (bare) return <div className="fixed inset-0 bg-black">{canvas}</div>;

  const togglePlay = () => {
    tankRef.current?.setPlaying(!playing);
    setPlaying(!playing);
  };

  const fullscreen = async () => {
    track('betta_fullscreen', slug);
    try {
      if (!frameRef.current?.requestFullscreen) throw new Error('unavailable');
      await frameRef.current.requestFullscreen();
    } catch {
      window.location.href = liveUrl(); // iPhone has no full screen for pages
    }
  };

  const liveUrl = () => {
    const clean = cleanName(name);
    return `${window.location.origin}${livePath(slug)}${clean ? `#${encodeURIComponent(clean)}` : ''}`;
  };

  const copyLink = async () => {
    const url = liveUrl();
    try {
      await navigator.clipboard.writeText(url);
      setMessage('Link copied. Paste it into Lively Wallpaper or any app that accepts a web page.');
      track('betta_copy_link', slug);
    } catch {
      setMessage(url);
    }
  };

  const saveStill = async () => {
    if (!tankRef.current) return;
    setWorking('still');
    try {
      const [w, h] = FORMATS[format].still;
      download(await tankRef.current.still(w, h), `${slug}-${w}x${h}.png`);
      setMessage(`Saved a ${w} × ${h} picture.`);
      track('betta_still', slug);
    } catch {
      setMessage('The picture could not be created. Try again.');
    } finally {
      setWorking(null);
    }
  };

  const recordLoop = async () => {
    if (!tankRef.current) return;
    setWorking('loop');
    setMessage(`Recording ${seconds} seconds. Keep this page open.`);
    try {
      const [w, h] = FORMATS[format].loop;
      const loop = await tankRef.current.record(w, h);
      download(loop.blob, `${slug}-loop-${w}x${h}.${loop.extension}`);
      setMessage(`Saved a ${seconds} second loop: ${(loop.blob.size / 1048576).toFixed(1)} MB, ${loop.extension.toUpperCase()}.`);
      track('betta_loop', slug);
    } catch (e) {
      if (e instanceof LoopCancelled) setMessage('Recording stopped because you left the page. Record again.');
      else if (e instanceof LoopUnsupported) setMessage('This browser cannot record video. Try Chrome, Edge or a recent Safari.');
      else setMessage('Recording failed. Try again.');
    } finally {
      setWorking(null);
    }
  };

  return (
    <div data-clarity-mask="true">
      <div ref={frameRef} className="aspect-[4/5] w-full overflow-hidden border-2 border-black bg-black shadow-brutal md:aspect-video">
        {canvas}
      </div>
      <p className="mt-3 font-mono text-[12px] text-gray-400">{calm ? 'Nothing to press. Go full screen and let it swim.' : 'Move to lead it. Tap to feed it. Hold to make it flare.'}</p>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-3">
          <label htmlFor="betta-name" className="grid gap-2 font-brutal text-xs font-black uppercase tracking-wide text-white">
            Draw it with your name
            <input
              id="betta-name"
              type="text"
              value={name}
              maxLength={14}
              placeholder="YOUR NAME"
              autoComplete="off"
              spellCheck={false}
              disabled={!!working}
              onChange={(e) => setName(e.target.value)}
              className="w-full border-[3px] border-brutal-neon-cyan bg-brutal-dark-deeper px-3 py-3 font-brutal text-lg font-black uppercase text-white outline-none placeholder:text-gray-600 focus-visible:border-white"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={fullscreen} disabled={!!working} className={`${button} ${primary}`}>Full screen</button>
            <button type="button" onClick={togglePlay} disabled={!!working} className={`${button} ${idle}`}>{playing ? 'Pause' : 'Play'}</button>
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <button type="button" onClick={copyLink} disabled={!!working} className={`${button} ${idle}`}>Copy live wallpaper link</button>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Download size">
            {(Object.keys(FORMATS) as Format[]).map((key) => (
              <button key={key} type="button" aria-pressed={format === key} disabled={!!working} onClick={() => setFormat(key)} className={`${button} ${format === key ? active : idle}`}>
                {FORMATS[key].label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={saveStill} disabled={!!working} className={`${button} ${idle}`}>{working === 'still' ? 'Saving…' : 'Save picture'}</button>
            <button type="button" onClick={recordLoop} disabled={!!working} className={`${button} ${idle}`}>{working === 'loop' ? 'Recording…' : 'Record loop'}</button>
          </div>
        </div>
      </div>
      <p role="status" className="mt-3 min-h-[1.5em] break-words font-mono text-[12px] leading-relaxed text-gray-300">{message}</p>
    </div>
  );
}
