import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LABS } from '../../config/labs';

/**
 * The one screen every tool shares: the result in the middle, what you bring under
 * it, settings at the side and a single button to take the result with you. Learn
 * one tool and you know them all.
 */
export interface SaveItem {
  name: string;
  /** File type or short note shown at the end of the row. */
  note?: string;
  run: () => void;
  disabled?: boolean;
}

interface Props {
  /** Address of the tool, as in config/labs.ts. */
  href: string;
  children: ReactNode;
  bring?: ReactNode;
  settings: ReactNode;
  /** Settings most people never need. Hidden until asked for. */
  more?: ReactNode;
  save: SaveItem[];
  saveLabel?: string;
  saveDisabled?: boolean;
  error?: string;
  /** Said aloud by screen readers and shown under the picture. */
  status?: string;
  /** False when the tool sends the visitor's file somewhere. */
  local?: boolean;
  privacy?: string;
  /** Lets people drop a file anywhere on the picture. */
  onDropFile?: (file: File) => void;
  /** Upright pictures get a taller area. */
  tall?: boolean;
  settingsLabel?: string;
}

const focus = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-brutal-neon-green';
const menu = 'absolute top-[50px] z-30 grid gap-0.5 rounded-[3px] border-2 border-brutal-neon-cyan bg-[#23232e] p-1.5 shadow-[6px_6px_0_#000]';
const row = `flex min-h-[44px] w-full items-center justify-between gap-4 rounded-[3px] px-3 py-2 text-left text-[15px] font-medium text-white hover:bg-[#31313f] disabled:opacity-40 ${focus}`;

/** Closes a menu on Escape, on a click elsewhere, or when focus leaves it. */
function useMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      ref.current?.querySelector('button')?.focus();
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('focusin', away);
      document.removeEventListener('keydown', key);
    };
  }, [open]);
  return { open, setOpen, ref };
}

export function ToolShell({
  href, children, bring, settings, more, save, saveLabel = 'Save', saveDisabled, error, status, local = true,
  privacy = 'Runs in your browser. Your files never leave your device.', onDropFile, tall, settingsLabel = 'Settings',
}: Props) {
  const tool = LABS.find((l) => l.href === href);
  const tools = useMenu();
  const out = useMenu();
  const [expanded, setExpanded] = useState(false);
  const [over, setOver] = useState(false);
  const single = save.length === 1;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div ref={tools.ref} className="relative">
            <button type="button" aria-expanded={tools.open} onClick={() => tools.setOpen(!tools.open)} className={`flex min-h-[44px] items-center gap-2.5 rounded-[3px] bg-[#181820] px-4 text-[16px] font-bold text-white hover:bg-[#23232e] ${focus}`}>
              {tool?.label}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
            </button>
            {tools.open && (
              <nav aria-label="Other tools" className={`${menu} left-0 w-[290px]`}>
                {LABS.map((l) => (
                  <a key={l.href} href={l.href} aria-current={l.href === href ? 'page' : undefined} className={`grid min-h-[48px] content-center rounded-[3px] px-3 py-1.5 hover:bg-[#31313f] ${l.href === href ? 'bg-[#31313f]' : ''} ${focus}`}>
                    <span className="text-[15px] font-semibold text-white">{l.label}</span>
                    <span className="text-[13px] text-gray-300">{l.description}</span>
                  </a>
                ))}
              </nav>
            )}
          </div>

          <div ref={out.ref} className="relative">
            <button
              type="button"
              aria-expanded={single ? undefined : out.open}
              disabled={saveDisabled || (single && save[0].disabled)}
              onClick={() => (single ? save[0].run() : out.setOpen(!out.open))}
              className={`min-h-[44px] rounded-[3px] bg-brutal-neon-cyan px-6 text-[15px] font-bold text-[#0d0d12] shadow-[4px_4px_0_#ff0080] hover:bg-white active:translate-x-0.5 active:translate-y-0.5 disabled:bg-[#31313f] disabled:text-gray-400 disabled:shadow-none ${focus}`}
            >
              {saveLabel}
            </button>
            {out.open && !single && (
              <div className={`${menu} right-0 w-[260px]`}>
                {save.map((s) => (
                  <button key={s.name} type="button" disabled={s.disabled} onClick={() => { out.setOpen(false); s.run(); }} className={row}>
                    <span>{s.name}</span>
                    <span className="text-[13px] text-gray-300">{s.note}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div
          onDragOver={onDropFile && ((e) => { e.preventDefault(); setOver(true); })}
          onDragLeave={onDropFile && (() => setOver(false))}
          onDrop={onDropFile && ((e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) onDropFile(f); })}
          className={`relative overflow-hidden rounded-[3px] border-2 bg-[#050607] ${tall ? 'h-[58svh] min-h-[380px]' : 'h-[40svh] min-h-[270px]'} lg:h-[clamp(320px,58vh,660px)] ${over ? 'border-brutal-neon-green' : 'border-[#34344a]'}`}
        >
          {children}
        </div>

        {bring && <div className="mt-3 flex flex-wrap items-center gap-2">{bring}</div>}
        {error && <p role="alert" className="mt-3 border-l-4 border-[#ff0080] bg-[#181820] px-4 py-3 text-[14px] text-white">{error}</p>}
        <p role="status" className="mt-2 text-[14px] text-gray-300 empty:hidden">{status}</p>
      </div>

      <section aria-label={settingsLabel} className="flex min-w-0 flex-col gap-5 rounded-[3px] border-2 border-[#34344a] bg-[#14141b] p-4 lg:min-h-[420px]">
        {settings}
        {more && (
          <>
            <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className={`min-h-[40px] self-start rounded-[3px] bg-[#23232e] px-4 text-[14px] font-semibold text-white hover:bg-[#31313f] ${focus}`}>
              {expanded ? 'Fewer settings' : 'More settings'}
            </button>
            {expanded && more}
          </>
        )}
        <p className="mt-auto flex items-baseline gap-2.5 pt-2 text-[13px] leading-snug text-gray-300">
          <span aria-hidden="true" className="h-2 w-2 shrink-0" style={{ background: local ? '#39ff14' : '#ff0080' }} />
          {privacy}
        </p>
      </section>
    </div>
  );
}
