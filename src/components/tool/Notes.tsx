/** Turns the analysis, which arrives as nested data, into something a person reads. */
const HEX = /#[0-9a-f]{6}\b/gi;
export const readable = (key: string) => {
  const s = key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').trim().toLowerCase();
  return s ? s[0].toUpperCase() + s.slice(1) : key;
};
const isEmpty = (v: unknown): boolean => v == null || v === '' || (Array.isArray(v) ? v.length === 0 : typeof v === 'object' && Object.values(v as object).every(isEmpty));
const plainValue = (v: unknown) => (typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v));
const simple = (v: unknown) => v === null || typeof v !== 'object';

function Swatches({ text }: { text: string }) {
  const colors = [...new Set(text.match(HEX) ?? [])];
  if (!colors.length) return null;
  return (
    <span className="mb-1.5 flex h-9 overflow-hidden rounded-[3px]">
      {colors.map((c) => <span key={c} title={c} className="flex-1" style={{ background: c }} />)}
    </span>
  );
}

function Value({ value }: { value: unknown }) {
  if (simple(value)) return <>{plainValue(value)}</>;
  if (Array.isArray(value)) {
    const items = value.filter((v) => !isEmpty(v));
    if (items.every(simple)) return <><Swatches text={items.join(' ')} />{items.map(plainValue).join(', ')}</>;
    return <span className="grid gap-2">{items.map((v, i) => <span key={i} className="block border-l-2 border-[#34344a] pl-3"><Value value={v} /></span>)}</span>;
  }
  return <Fields data={value as Record<string, unknown>} />;
}

function Fields({ data }: { data: Record<string, unknown> }) {
  return (
    <span className="grid gap-2.5">
      {Object.entries(data).filter(([, v]) => !isEmpty(v)).map(([k, v]) => (
        <span key={k} className="block">
          <span className="block text-[13px] text-gray-400">{readable(k)}</span>
          <span className="block break-words text-[15px] leading-snug text-gray-100"><Value value={v} /></span>
        </span>
      ))}
    </span>
  );
}

export function Notes({ data }: { data: Record<string, unknown> }) {
  const parts = Object.entries(data).filter(([, v]) => !isEmpty(v));
  if (!parts.length) return <p className="text-[15px] text-gray-300">The model returned no breakdown data. Try another image.</p>;
  return (
    <>
      {parts.map(([key, value], i) => (
        <details key={key} open={i < 3} className="group border-t-2 border-[#23232e] pt-3">
          <summary className="cursor-pointer text-[16px] font-semibold text-brutal-neon-cyan">{readable(key)}</summary>
          <div className="mt-3"><Value value={value} /></div>
        </details>
      ))}
    </>
  );
}

export function notesAsText(data: unknown, depth = 0): string {
  const pad = '  '.repeat(depth);
  if (simple(data)) return pad + plainValue(data);
  if (Array.isArray(data)) return data.filter((v) => !isEmpty(v)).map((v) => (simple(v) ? `${pad}- ${plainValue(v)}` : notesAsText(v, depth))).join('\n');
  return Object.entries(data as object).filter(([, v]) => !isEmpty(v)).map(([k, v]) => (simple(v) ? `${pad}${readable(k)}: ${plainValue(v)}` : `${depth ? '' : '\n'}${pad}${readable(k)}\n${notesAsText(v, depth + 1)}`)).join('\n').replace(/^\n/, '');
}
