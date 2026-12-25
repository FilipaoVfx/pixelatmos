import { useMemo, useState } from 'react';
import { readSvgFile } from '@filipaovfx/svg3d';
import { optimizeSvg, formatBytes, DEFAULT_OPTIONS, type OptimizeOptions } from '../lib/svgOptimize';
import { ToolShell } from './tool/ToolShell';
import { Empty, PickFile, plain, Range, Toggle } from './tool/controls';

/** Shown as an image, so nothing inside the visitor's file can run in the page. */
const asImage = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(/<svg[^>]*\sxmlns=/.test(svg) ? svg : svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'))}`;

/**
 * Client-side SVG optimizer. The file is read in the browser and never uploaded.
 * Both versions render side by side: an optimizer you can't verify is one you
 * can't trust.
 */
export default function SvgOptimizer() {
  const [svg, setSvg] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [opts, setOpts] = useState<OptimizeOptions>(DEFAULT_OPTIONS);
  const result = useMemo(() => (svg ? optimizeSvg(svg, opts) : null), [svg, opts]);

  const open = async (file: File) => {
    setError('');
    setStatus('');
    try {
      setSvg(await readSvgFile(file));
      setName(file.name.replace(/\.svg$/i, ''));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read that SVG.');
    }
  };
  const example = async () => {
    try {
      const res = await fetch('/clown-face-svgrepo-com.svg');
      if (!res.ok) throw new Error();
      await open(new File([await res.blob()], 'clown-face.svg', { type: 'image/svg+xml' }));
    } catch {
      setError('The example could not be loaded. Choose your own SVG instead.');
    }
  };
  const download = () => {
    if (!result) return;
    const url = URL.createObjectURL(new Blob([result.svg], { type: 'image/svg+xml' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `${name || 'optimized'}.min.svg` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 20_000);
  };
  const copy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.svg);
      setStatus('Code copied.');
    } catch {
      setError('The browser blocked the clipboard. Use Download instead.');
    }
  };

  return (
    <ToolShell
      href="/svg-optimizer/"
      saveDisabled={!result}
      save={[{ name: 'Download', note: '.min.svg', run: download }, { name: 'Copy the code', run: copy }]}
      onDropFile={open}
      error={error}
      status={status || (result && opts.precision < 2 ? 'With fewer than 2 decimals, curves and soft colors can shift. Compare both pictures.' : '')}
      bring={svg && (
        <>
          <PickFile grow accept=".svg,image/svg+xml" label="Choose another SVG" onFile={open} />
          <button type="button" className={plain} onClick={() => { setSvg(null); setName(''); setError(''); setStatus(''); }}>Remove {name}.svg</button>
        </>
      )}
      settings={
        <>
          {result && (
            <div>
              <p className="font-brutal text-[30px] font-black uppercase leading-none tracking-tight text-brutal-neon-green">{result.savedPercent.toFixed(1)}% saved</p>
              <p className="mt-2 text-[15px] text-gray-200">Before {formatBytes(result.originalBytes)}, after {formatBytes(result.optimizedBytes)}.</p>
            </div>
          )}
          <Range label="Decimals to keep" min={0} max={5} value={opts.precision} onChange={(precision) => setOpts((o) => ({ ...o, precision }))} />
          <Toggle label="Remove width and height" on={opts.removeDimensions} onChange={(removeDimensions) => setOpts((o) => ({ ...o, removeDimensions }))} />
          <Toggle label="Remove title and description" on={opts.removeTitleDesc} onChange={(removeTitleDesc) => setOpts((o) => ({ ...o, removeTitleDesc }))} />
          {result && result.notes.length > 0 && (
            <div>
              <h2 className="text-[15px] font-medium text-white">What was removed</h2>
              <ul className="mt-2 grid gap-1 text-[14px] text-gray-300">{result.notes.map((n) => <li key={n}>{n}</li>)}</ul>
            </div>
          )}
        </>
      }
    >
      {svg && result ? (
        <div className="grid h-full grid-cols-2 gap-3 p-3">
          {[['Original', svg, result.originalBytes], ['Optimized', result.svg, result.optimizedBytes]].map(([label, markup, bytes]) => (
            <figure key={label as string} className="flex min-h-0 min-w-0 flex-col rounded-[3px] bg-[#eef2f0] text-[#0d0d12]">
              <div className="min-h-0 flex-1 p-4"><img src={asImage(markup as string)} alt={`${label} version of ${name}.svg`} className="h-full w-full object-contain" /></div>
              <figcaption className="flex flex-wrap justify-between gap-x-3 px-4 pb-3 text-[14px]"><span className="font-bold">{label}</span><span>{formatBytes(bytes as number)}</span></figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <Empty title="Drop an SVG here" note="You will see the original and the smaller version side by side.">
          <div className="flex flex-wrap justify-center gap-2">
            <PickFile accept=".svg,image/svg+xml" label="Choose an SVG" onFile={open} />
            <button type="button" className={plain} onClick={example}>Try an example</button>
          </div>
        </Empty>
      )}
    </ToolShell>
  );
}
