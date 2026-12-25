import { useCallback, useEffect, useRef, useState } from 'react';
import { LIVE_ITEMS } from '../../data/live-art';
import { track } from '../../lib/track';
import { Choice, plain, Range, Toggle } from '../../components/tool/controls';
import { cssMatrix, FULL, isUsable, type Quad } from './homography';

const TEXT = {
  en: {
    settings: 'Stage settings', visual: 'Visual', change: 'Change every', never: 'Never', minutes: 'min', brightness: 'Brightness', mirror: 'Mirror', fit: 'Fit to wall', done: 'Done', reset: 'Reset corners',
    start: 'Start projecting', stop: 'Exit full screen', dark: 'Dark, best for projectors', light: 'Light, for bright rooms',
    hint: 'Drag each corner until the picture fits your wall. Arrow keys move the selected corner.', corners: ['Top left corner', 'Top right corner', 'Bottom right corner', 'Bottom left corner'],
  },
  es: {
    settings: 'Ajustes', visual: 'Visual', change: 'Cambiar cada', never: 'Nunca', minutes: 'min', brightness: 'Brillo', mirror: 'Espejo', fit: 'Ajustar a la pared', done: 'Listo', reset: 'Restaurar esquinas',
    start: 'Empezar a proyectar', stop: 'Salir de pantalla completa', dark: 'Oscuros, los mejores para proyectar', light: 'Claros, para salas con luz',
    hint: 'Arrastra cada esquina hasta que la imagen encaje en tu pared. Las flechas mueven la esquina seleccionada.', corners: ['Esquina superior izquierda', 'Esquina superior derecha', 'Esquina inferior derecha', 'Esquina inferior izquierda'],
  },
};

const STORE = 'pixelatmos.projector';
const FADE_MS = 900;
const MINUTES = [0, 5, 15, 30, 60];

interface Saved { quad: Quad; brightness: number; mirror: boolean }

function load(): Saved {
  const fallback: Saved = { quad: FULL, brightness: 100, mirror: false };
  try {
    const s = JSON.parse(localStorage.getItem(STORE) ?? 'null') as Partial<Saved> | null;
    if (!s) return fallback;
    const quad = Array.isArray(s.quad) && s.quad.length === 4 && s.quad.flat().every((n) => typeof n === 'number' && Number.isFinite(n)) && isUsable(s.quad) ? s.quad : FULL;
    return { quad, brightness: Math.min(100, Math.max(20, Number(s.brightness) || 100)), mirror: s.mirror === true };
  } catch {
    return fallback;
  }
}

/** Plays a live piece full screen, fits it to a wall by its corners, and can change it over time. */
export function ProjectorStage({ lang = 'en' }: { lang?: 'en' | 'es' }) {
  const t = TEXT[lang];
  const rootRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<[number, number]>([1600, 900]);
  const [slug, setSlug] = useState(LIVE_ITEMS[0].slug);
  const [shown, setShown] = useState(LIVE_ITEMS[0].slug);
  const [ready, setReady] = useState(false);
  const [every, setEvery] = useState(0);
  const [saved, setSaved] = useState<Saved>({ quad: FULL, brightness: 100, mirror: false });
  const [fitting, setFitting] = useState(false);
  const [full, setFull] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const drag = useRef<number | null>(null);

  useEffect(() => {
    setSaved(load());
    const asked = new URLSearchParams(window.location.search).get('piece');
    if (asked && LIVE_ITEMS.some((i) => i.slug === asked)) {
      setSlug(asked);
      setShown(asked);
    }
    // Projectors are happier without a second heavy page fighting for the GPU.
    const el = areaRef.current!;
    const measure = () => setSize([el.clientWidth, el.clientHeight]);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const update = useCallback((change: Partial<Saved>) => {
    setSaved((s) => {
      const next = { ...s, ...change };
      try {
        localStorage.setItem(STORE, JSON.stringify(next));
      } catch { /* private window: it still works, it is just not remembered */ }
      return next;
    });
  }, []);

  // Fade out, swap the piece, fade in once it has loaded.
  useEffect(() => {
    if (slug === shown) return;
    setReady(false);
    const timer = setTimeout(() => setShown(slug), FADE_MS);
    return () => clearTimeout(timer);
  }, [slug, shown]);

  useEffect(() => {
    if (!every) return;
    const timer = setInterval(() => {
      setSlug((current) => {
        const group = LIVE_ITEMS.filter((i) => i.dark === LIVE_ITEMS.find((x) => x.slug === current)!.dark);
        return group[(group.findIndex((i) => i.slug === current) + 1) % group.length].slug;
      });
    }, every * 60_000);
    return () => clearInterval(timer);
  }, [every]);

  // Full screen: hide the controls when nobody moves, and keep the screen awake.
  useEffect(() => {
    const onChange = () => setFull(document.fullscreenElement === rootRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);
  useEffect(() => {
    if (!full) {
      setQuiet(false);
      return;
    }
    let timer = 0;
    const wake = () => {
      setQuiet(false);
      clearTimeout(timer);
      timer = window.setTimeout(() => setQuiet(true), 4000);
    };
    wake();
    const events = ['pointermove', 'pointerdown', 'keydown'] as const;
    events.forEach((e) => window.addEventListener(e, wake));
    let lock: WakeLockSentinel | null = null;
    const keepAwake = () => {
      if (!document.hidden) navigator.wakeLock?.request('screen').then((l) => { lock = l; }, () => {});
    };
    keepAwake();
    document.addEventListener('visibilitychange', keepAwake);
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, wake));
      document.removeEventListener('visibilitychange', keepAwake);
      void lock?.release().catch(() => {});
    };
  }, [full]);

  const toggleFull = async () => {
    if (full) {
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
      setFull(false);
      return;
    }
    track('projector_start', slug);
    try {
      if (!rootRef.current?.requestFullscreen) throw new Error('unavailable');
      await rootRef.current.requestFullscreen();
    } catch {
      setFull(true); // no full screen here (iPhone): fill the window instead, keeping the fit
    }
  };

  const moveCorner = (index: number, x: number, y: number) => {
    const quad = saved.quad.map((c) => [...c]) as Quad;
    quad[index] = [Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))];
    if (isUsable(quad)) update({ quad });
  };
  const onCornerMove = (e: React.PointerEvent) => {
    if (drag.current === null) return;
    const r = areaRef.current!.getBoundingClientRect();
    moveCorner(drag.current, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  };
  const onCornerKey = (index: number) => (e: React.KeyboardEvent) => {
    const by = e.shiftKey ? 10 : 1;
    const step: Record<string, [number, number]> = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] };
    const d = step[e.key];
    if (!d) return;
    e.preventDefault();
    moveCorner(index, saved.quad[index][0] + d[0] / size[0], saved.quad[index][1] + d[1] / size[1]);
  };

  const piece = LIVE_ITEMS.find((i) => i.slug === shown)!;
  const hidden = full && quiet && !fitting;
  const groups = [[t.dark, true], [t.light, false]] as const;

  return (
    <div ref={rootRef} className={`${full ? 'fixed inset-0 z-[10000] flex h-full w-full flex-col bg-black' : 'grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]'} ${hidden ? 'cursor-none' : ''}`}>
      <div ref={areaRef} className={`relative w-full overflow-hidden bg-black ${full ? 'min-h-0 flex-1' : 'aspect-video rounded-[3px] outline outline-2 outline-[#34344a]'}`} onPointerMove={onCornerMove} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
        <div className="absolute left-0 top-0" style={{ width: size[0], height: size[1], transformOrigin: '0 0', transform: cssMatrix(saved.quad, size[0], size[1]) }}>
          <iframe
            key={piece.slug}
            src={`${piece.live}?fps=60`}
            title={`${piece.name}. ${piece.summary}`}
            tabIndex={-1}
            onLoad={() => setTimeout(() => setReady(true), 1200)}
            className="pointer-events-none block h-full w-full border-0"
            style={{ opacity: ready && slug === shown ? saved.brightness / 100 : 0, transition: `opacity ${FADE_MS}ms`, transform: saved.mirror ? 'scaleX(-1)' : undefined }}
          />
          {fitting && (
            <div className="pointer-events-none absolute inset-0 border-4 border-white" style={{ backgroundImage: 'linear-gradient(#fff6 1px, transparent 1px), linear-gradient(90deg, #fff6 1px, transparent 1px)', backgroundSize: '12.5% 12.5%' }} />
          )}
        </div>
        {fitting && saved.quad.map((c, i) => (
          <button
            key={t.corners[i]}
            type="button"
            aria-label={t.corners[i]}
            onKeyDown={onCornerKey(i)}
            onPointerDown={(e) => { drag.current = i; areaRef.current!.setPointerCapture(e.pointerId); e.currentTarget.focus(); }}
            className="absolute h-12 w-12 touch-none cursor-move rounded-full border-4 border-black bg-brutal-neon-cyan outline-offset-2 focus-visible:outline focus-visible:outline-4 focus-visible:outline-white"
            style={{ left: `clamp(0px, calc(${c[0] * 100}% - 24px), calc(100% - 48px))`, top: `clamp(0px, calc(${c[1] * 100}% - 24px), calc(100% - 48px))` }}
          />
        ))}
        {fitting && <p className="pointer-events-none absolute left-1/2 top-1/2 w-max max-w-[80%] -translate-x-1/2 -translate-y-1/2 bg-black/85 px-4 py-3 text-center text-sm text-white">{t.hint}</p>}
      </div>

      <section aria-label={t.settings} className={full ? `absolute inset-x-0 bottom-0 flex flex-wrap items-end gap-4 bg-black/85 p-4 transition-opacity duration-500 ${hidden ? 'pointer-events-none opacity-0' : ''}` : 'flex min-w-0 flex-col gap-5 rounded-[3px] border-2 border-[#34344a] bg-[#14141b] p-4'}>
        <div className={full ? 'order-last flex flex-wrap gap-2' : 'grid gap-3'}>
          <button type="button" onClick={toggleFull} className="min-h-[50px] rounded-[3px] bg-brutal-neon-cyan px-5 text-[16px] font-bold text-[#0d0d12] shadow-[4px_4px_0_#ff0080] hover:bg-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-brutal-neon-green">{full ? t.stop : t.start}</button>
          <button type="button" aria-pressed={fitting} onClick={() => { setFitting(!fitting); if (!fitting) track('projector_fit'); }} className={`${plain} ${fitting ? 'outline outline-2 outline-brutal-neon-cyan' : ''}`}>{fitting ? t.done : t.fit}</button>
          {fitting && <button type="button" onClick={() => update({ quad: FULL })} className={plain}>{t.reset}</button>}
        </div>

        {full ? (
          <label className="grid min-w-0 flex-[2_1_200px] gap-1 text-[14px] text-gray-200">
            {t.visual}
            <select value={slug} onChange={(e) => setSlug(e.target.value)} className="min-h-[46px] w-full rounded-[3px] border-2 border-[#34344a] bg-[#0d0d12] px-3 text-[15px] text-white">
              {groups.map(([label, dark]) => (
                <optgroup key={label} label={label}>
                  {LIVE_ITEMS.filter((i) => i.dark === dark).map((i) => <option key={i.slug} value={i.slug}>{i.name}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
        ) : (
          <div role="group" aria-label={t.visual}>
            <p className="mb-2 flex justify-between gap-3 text-[15px] font-medium text-white"><span>{t.visual}</span><span className="truncate font-normal text-gray-300">{LIVE_ITEMS.find((i) => i.slug === slug)!.name}</span></p>
            <div className="max-h-[236px] overflow-y-auto pr-1">
              {groups.map(([label, dark]) => (
                <div key={label} className="mb-3">
                  <p className="mb-1.5 text-[13px] text-gray-400">{label}</p>
                  <div className="grid grid-cols-4 gap-1.5 p-0.5">
                    {LIVE_ITEMS.filter((i) => i.dark === dark).map((i) => (
                      <button key={i.slug} type="button" title={i.name} aria-label={i.name} aria-pressed={i.slug === slug} onClick={() => setSlug(i.slug)} className={`overflow-hidden rounded-[3px] outline-offset-0 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-brutal-neon-green ${i.slug === slug ? 'outline outline-2 outline-brutal-neon-cyan' : ''}`}>
                        <img src={i.poster} alt="" loading="lazy" decoding="async" width={64} height={64} className="block aspect-square w-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className={full ? 'min-w-[160px] flex-1' : ''}><Range label={t.brightness} min={20} max={100} step={5} value={saved.brightness} show={`${saved.brightness}%`} onChange={(brightness) => update({ brightness })} /></div>
        <Choice label={t.change} value={every} options={MINUTES.map((m) => ({ id: m, name: m ? `${m} ${t.minutes}` : t.never }))} onChange={setEvery} />
        <Toggle label={t.mirror} on={saved.mirror} onChange={(mirror) => update({ mirror })} />
      </section>
    </div>
  );
}
