import { useEffect, useRef, useState } from 'react';
import { BETTAS, isCalm, livePath } from '../../../data/bettas';
import { track } from '../../../lib/track';
import { WordField } from '../../../components/tool/controls';
import { FORMATS, UsePiece, type Format } from '../../live-art/UsePiece';
import { BettaTank, cleanName, LoopCancelled, loopSeconds, LoopUnsupported } from '../engine';

interface Props {
  slug: string;
  /** Only the fish, filling the window: used as a live wallpaper. */
  bare?: boolean;
}

const HOLD_MS = 240;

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

  const saveStill = async (format: Format) => {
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

  const recordLoop = async (format: Format) => {
    if (!tankRef.current) return;
    setWorking('loop');
    setMessage(`Recording ${seconds} seconds. Keep this page open.`);
    try {
      const [w, h] = FORMATS[format].clip;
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
      <div ref={frameRef} className="aspect-[4/5] w-full overflow-hidden rounded-[3px] border-2 border-[#34344a] bg-black md:aspect-auto md:h-[clamp(380px,64vh,740px)]">
        {canvas}
      </div>
      <UsePiece
        slug={slug} busy={!!working} playing={playing} seconds={seconds} message={message}
        hint={calm ? 'Nothing to press. Go full screen and let it swim.' : 'Move to lead it. Tap to feed it. Hold to make it flare.'}
        onPlay={togglePlay} onFull={fullscreen} onCopy={copyLink} onStill={saveStill} onClip={recordLoop}
      >
        <div className="grid w-full gap-2 md:w-[280px]">
          <span className="text-[15px] font-medium text-white">Draw it with your name</span>
          <WordField label="Your name" value={name} max={14} disabled={!!working} onChange={setName} />
        </div>
      </UsePiece>
    </div>
  );
}
