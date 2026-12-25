import { useEffect, useRef, useState, type ReactNode } from 'react';
import { plain } from '../../components/tool/controls';
import { stagePath } from '../../data/live-art';

export const FORMATS = {
  desktop: { still: [3840, 2160], clip: [1920, 1080] },
  phone: { still: [1440, 3120], clip: [1080, 1920] },
} as const;
export type Format = keyof typeof FORMATS;

interface Props {
  slug: string;
  busy: boolean;
  playing: boolean;
  seconds: number;
  message: string;
  hint: string;
  onPlay: () => void;
  onFull: () => void;
  onCopy: () => void;
  onStill: (format: Format) => void;
  onClip: (format: Format) => void;
  /** What can be changed in the piece itself: its style, its dance, its name. */
  children?: ReactNode;
}

const focus = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-brutal-neon-green';
const row = `flex min-h-[48px] w-full flex-wrap items-baseline justify-between gap-x-4 rounded-[3px] px-3 py-2.5 text-left hover:bg-[#23232e] disabled:opacity-40 ${focus}`;

/** Everything a visitor can do with a piece, sorted by where they want it. */
export function UsePiece({ slug, busy, playing, seconds, message, hint, onPlay, onFull, onCopy, onStill, onClip, children }: Props) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) menuRef.current?.scrollIntoView({ block: 'nearest' }); }, [open]);
  const size = (f: Format, k: 'still' | 'clip') => FORMATS[f][k].join(' × ');
  const groups: { place: string; ways: { name: string; note: string; run: () => void }[] }[] = [
    { place: 'On my computer', ways: [{ name: 'Copy live wallpaper link', note: 'Paste it in Lively Wallpaper', run: onCopy }, { name: 'Save a picture', note: size('desktop', 'still'), run: () => onStill('desktop') }] },
    { place: 'On my phone', ways: [{ name: 'Save a picture', note: size('phone', 'still'), run: () => onStill('phone') }, { name: 'Record a tall video', note: `${seconds} seconds`, run: () => onClip('phone') }] },
    { place: 'On a TV or a wall', ways: [{ name: 'Open it in Stage', note: 'Fits it to your wall', run: () => { window.location.href = stagePath(slug); } }, { name: 'Record a wide video', note: `${seconds} seconds`, run: () => onClip('desktop') }] },
  ];
  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" aria-expanded={open} disabled={busy} onClick={() => setOpen(!open)} className={`min-h-[48px] rounded-[3px] bg-brutal-neon-cyan px-6 text-[16px] font-bold text-[#0d0d12] shadow-[4px_4px_0_#ff0080] hover:bg-white disabled:bg-[#31313f] disabled:text-gray-400 disabled:shadow-none ${focus}`}>
            {busy ? 'Working…' : open ? 'Close' : 'Use this piece'}
          </button>
          <button type="button" disabled={busy} onClick={onFull} className={plain}>Full screen</button>
          <button type="button" disabled={busy} onClick={onPlay} className={plain}>{playing ? 'Pause' : 'Play'}</button>
        </div>
        {children && <div className="flex flex-1 flex-wrap items-end gap-x-6 gap-y-4 md:justify-end">{children}</div>}
      </div>
      <p role="status" className="mt-3 break-words text-[14px] text-gray-300">{message || hint}</p>
      {open && (
        <div ref={menuRef} className="mt-3 grid scroll-mb-24 gap-4 rounded-[3px] border-2 border-brutal-neon-cyan bg-[#14141b] p-4 md:grid-cols-3">
          {groups.map((g) => (
            <section key={g.place} aria-label={g.place}>
              <h2 className="mb-1 border-l-4 border-[#ff0080] pl-3 text-[16px] font-bold text-white">{g.place}</h2>
              {g.ways.map((w) => (
                <button key={w.name} type="button" disabled={busy} onClick={w.run} className={row}>
                  <span className="text-[15px] font-medium text-white">{w.name}</span>
                  <span className="text-[13px] text-gray-300">{w.note}</span>
                </button>
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
