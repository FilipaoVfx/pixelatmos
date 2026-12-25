import { useId, useRef, type ReactNode } from 'react';

const focus = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-brutal-neon-green';

export function Range({ label, value, min, max, step = 1, show, disabled, onChange }: { label: string; value: number; min: number; max: number; step?: number; show?: string; disabled?: boolean; onChange: (v: number) => void }) {
  return (
    <label className={`grid gap-1 ${disabled ? 'opacity-40' : ''}`}>
      <span className="flex justify-between text-[15px] text-white"><span className="font-medium">{label}</span><span className="text-gray-300">{show ?? value}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} className={`h-8 w-full cursor-pointer accent-brutal-neon-cyan ${focus}`} />
    </label>
  );
}

export function Toggle({ label, on, disabled, onChange }: { label: string; on: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={() => onChange(!on)} className={`flex min-h-[40px] items-center justify-between gap-3 text-left text-[15px] font-medium text-white disabled:opacity-40 ${focus}`}>
      <span>{label}</span>
      <span aria-hidden="true" className={`flex h-[26px] w-[44px] shrink-0 rounded-[3px] p-[3px] ${on ? 'justify-end bg-[#1f9e0c]' : 'bg-[#4b4b5e]'}`}><span className="h-5 w-5 rounded-[2px] bg-white" /></span>
    </button>
  );
}

export function Choice<T extends string | number>({ label, value, options, disabled, onChange }: { label: string; value: T | undefined; options: { id: T; name: string; hint?: string }[]; disabled?: boolean; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="grid gap-2">
      <span className="text-[15px] font-medium text-white">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button key={o.id} type="button" title={o.hint} aria-pressed={o.id === value} disabled={disabled} onClick={() => onChange(o.id)} className={`min-h-[40px] rounded-[3px] border-2 px-2.5 text-[14px] font-semibold disabled:opacity-40 ${o.id === value ? 'border-brutal-neon-cyan bg-[#003d3f] text-brutal-neon-cyan' : 'border-[#23232e] bg-[#23232e] text-white hover:border-[#5a5a70]'} ${focus}`}>
            {o.name}
          </button>
        ))}
      </div>
    </div>
  );
}

export const plain = `min-h-[46px] rounded-[3px] bg-[#181820] px-4 text-[15px] font-medium text-white hover:bg-[#23232e] disabled:opacity-40 ${focus}`;

/** A button that opens the file picker. */
export function PickFile({ accept, label, disabled, grow, onFile }: { accept: string; label: string; disabled?: boolean; grow?: boolean; onFile: (f: File) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" disabled={disabled} onClick={() => ref.current?.click()} className={`${plain} ${grow ? 'flex-1' : ''}`}>{label}</button>
      <input ref={ref} type="file" accept={accept} aria-label={label} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onFile(f); }} />
    </>
  );
}

export function WordField({ label, value, max, disabled, onChange }: { label: string; value: string; max: number; disabled?: boolean; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div className="relative min-w-[160px] flex-1">
      <label htmlFor={id} className="sr-only">{label}</label>
      <input id={id} type="text" value={value} maxLength={max} disabled={disabled} placeholder={label} autoComplete="off" spellCheck={false} onFocus={(e) => e.currentTarget.select()} onChange={(e) => onChange(e.target.value)} className={`h-[46px] w-full rounded-[3px] border-2 border-[#34344a] bg-[#0d0d12] pl-4 pr-14 text-[17px] font-semibold text-white focus:border-brutal-neon-cyan focus:outline-none disabled:opacity-40`} />
      <span aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[13px] text-gray-400">{value.length}/{max}</span>
    </div>
  );
}

/** What the picture area shows before there is a picture. */
export function Empty({ title, note, children }: { title: string; note?: string; children?: ReactNode }) {
  return (
    <div className="grid h-full place-content-center justify-items-center gap-3 p-6 text-center">
      <p className="text-[20px] font-bold text-white">{title}</p>
      {note && <p className="max-w-[44ch] text-[14px] text-gray-300">{note}</p>}
      {children}
    </div>
  );
}
