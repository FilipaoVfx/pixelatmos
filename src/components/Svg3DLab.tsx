import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { PRESETS, analyzeSvg, exportCanvasPng, exportSceneGlb, exportHighLodGlb, readSvgFile, type PresetName, type AssetProfile, type MaterialPreset } from '@filipaovfx/svg3d';
import { ToolShell } from './tool/ToolShell';
import { Choice, Empty, PickFile, plain, Range, Toggle, WordField } from './tool/controls';
import { WebGLBoundary } from './tool/WebGLBoundary';

const Svg3D = lazy(() => import('@filipaovfx/svg3d').then((m) => ({ default: m.Svg3D })));
const LayeredSvg3D = lazy(() => import('@filipaovfx/svg3d').then((m) => ({ default: m.LayeredSvg3D })));

const title = (s: string) => s[0].toUpperCase() + s.slice(1);
const PRESET_OPTIONS = (Object.keys(PRESETS) as PresetName[]).map((id) => ({ id, name: title(id) }));
const MATERIALS = (['default', 'plastic', 'metal', 'glass', 'emissive', 'chrome', 'gold'] as MaterialPreset[]).map((id) => ({ id, name: title(id) }));

type Override = { depth?: number; material?: MaterialPreset; color?: string; visible?: boolean };
type Overrides = Record<string, Override>;

/** Pick a layer of the SVG, then change its depth, material, color or visibility. */
function LayerEditor({ profile, ovr, onChange }: { profile: AssetProfile; ovr: Overrides; onChange: (id: string, patch: Override) => void }) {
  const [sel, setSel] = useState<string>(profile.layers[0]?.id ?? '');
  const layer = profile.layers.find((l) => l.id === sel) ?? profile.layers[0];
  if (!layer) return null;
  const o = ovr[layer.id] ?? {};
  const color = o.color ?? layer.fill ?? '#cccccc';

  return (
    <>
      <div>
        <h2 className="text-[15px] font-medium text-white">Layers ({profile.layerCount})</h2>
        <p className="mt-0.5 text-[13px] text-gray-400">{title(profile.complexity)}, about {profile.estimatedVertices.toLocaleString()} points</p>
        <ul className="mt-2 grid max-h-44 gap-1 overflow-y-auto pr-1">
          {profile.layers.map((l) => (
            <li key={l.id}>
              <button type="button" aria-pressed={layer.id === l.id} onClick={() => setSel(l.id)} className={`flex min-h-[36px] w-full items-center gap-2.5 rounded-[3px] border-2 px-2.5 text-left text-[14px] ${layer.id === l.id ? 'border-brutal-neon-cyan bg-[#003d3f] text-white' : 'border-transparent bg-[#23232e] text-gray-200 hover:border-[#5a5a70]'}`}>
                <span className="h-3 w-3 shrink-0 border border-black" style={{ background: ovr[l.id]?.color ?? l.fill ?? '#555' }} />
                <span className="truncate">{l.id}</span>
                {ovr[l.id]?.visible === false && <span className="ml-auto text-[13px] text-gray-400">Hidden</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <Range label="Layer depth" min={2} max={80} value={o.depth ?? layer.depth} onChange={(depth) => onChange(layer.id, { depth })} />
      <Choice label="Layer material" value={o.material ?? layer.material} options={MATERIALS} onChange={(material) => onChange(layer.id, { material })} />
      <label className="flex min-h-[40px] items-center justify-between text-[15px] font-medium text-white">
        Layer color
        <input type="color" value={/^#[0-9a-f]{6}$/i.test(color) ? color : '#cccccc'} onChange={(e) => onChange(layer.id, { color: e.target.value })} className="h-9 w-14 cursor-pointer rounded-[3px] border-2 border-[#34344a] bg-transparent" />
      </label>
      <Toggle label="Show this layer" on={o.visible !== false} onChange={(visible) => onChange(layer.id, { visible })} />
      <button type="button" className={plain} onClick={() => onChange(layer.id, { depth: undefined, material: undefined, color: undefined })}>Reset layer</button>
      {profile.warnings.length > 0 && <ul className="grid gap-1 text-[13px] text-brutal-neon-yellow">{profile.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
    </>
  );
}

// Curated demo SVGs (in public/) — one click to show the layered SVG→3D system
// without needing the user to have an SVG on hand. Rich emoji faces exercise the
// per-shape segmentation, gradient capture and spatial reconstruction.
const EXAMPLES: { file: string; label: string }[] = [
  { file: 'money-mouth-face-svgrepo-com.svg', label: 'Money' },
  { file: 'rolling-on-the-floor-laughing-svgrepo-com.svg', label: 'ROFL' },
  { file: 'clown-face-svgrepo-com.svg', label: 'Clown' },
  { file: 'face-screaming-in-fear-svgrepo-com.svg', label: 'Scream' },
];

export default function Svg3DLab() {
  const [text, setText] = useState('CW');
  const [preset, setPreset] = useState<PresetName>('neon');
  const [svg, setSvg] = useState<string | null>(null);
  const [svgName, setSvgName] = useState('');
  const [error, setError] = useState('');
  const [canExport, setCanExport] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportQuality, setExportQuality] = useState<'high' | 'draft'>('high');
  const [overrides, setOverrides] = useState<Overrides>({});
  const [committed, setCommitted] = useState<Overrides>({});

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<unknown>(null);

  const profile = useMemo(() => (svg ? analyzeSvg(svg) : null), [svg]);

  // Debounce overrides → fewer re-extrusions while dragging sliders.
  useEffect(() => {
    const t = setTimeout(() => setCommitted(overrides), 200);
    return () => clearTimeout(t);
  }, [overrides]);

  const patchLayer = (id: string, patch: Override) =>
    setOverrides((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));

  const open = async (file: File) => {
    setError('');
    try {
      const next = await readSvgFile(file);
      setCanExport(false);
      setOverrides({});
      setCommitted({});
      setSvg(next);
      setSvgName(file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read SVG.');
    }
  };

  const loadExample = async (ex: { file: string; label: string }) => {
    setError(''); setCanExport(false); setOverrides({}); setCommitted({});
    try {
      const res = await fetch('/' + ex.file);
      if (!res.ok) throw new Error('Could not load example.');
      setSvg(await res.text());
      setSvgName(ex.label);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load example.');
    }
  };

  const clearSvg = () => { setSvg(null); setSvgName(''); setCanExport(false); setOverrides({}); setCommitted({}); };
  const onExportPng = () => canvasRef.current && exportCanvasPng(canvasRef.current, 'pixelatmos-3d.png');
  const onExportGlb = async () => {
    setError('');
    // Uploaded SVG → rebuild a HIGH-LOD model off-screen (crisp curves), then
    // export. The viewport stays 'draft' for 60fps. Text mode falls back to the
    // live scene (no layered high-LOD path for text yet).
    setExporting(true);
    try {
      if (svg) await exportHighLodGlb(svg, 'pixelatmos-3d.glb', { overrides: committed, quality: exportQuality });
      else await exportSceneGlb(sceneRef.current, 'pixelatmos-3d.glb');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'GLB export failed.');
    } finally {
      setExporting(false);
    }
  };
  const onCanvas = (c: HTMLCanvasElement) => { canvasRef.current = c; setCanExport(true); };
  const onScene = (s: unknown) => { sceneRef.current = s; };

  return (
    <ToolShell
      href="/3d-lab/"
      saveDisabled={!canExport || exporting}
      saveLabel={exporting ? 'Saving…' : 'Save'}
      save={[{ name: 'Picture', note: 'PNG', run: onExportPng }, { name: '3D model', note: 'GLB', run: onExportGlb }]}
      onDropFile={open}
      error={error}
      status={svg ? 'Pick a layer, then change its depth, material or color. Drag to turn it.' : 'Drag to turn it. Type a word, drop an SVG or open an example.'}
      bring={
        <>
          {svg ? (
            <button type="button" onClick={clearSvg} className={`${plain} flex-1`}>Remove {svgName}</button>
          ) : (
            <WordField label="Your word" value={text} max={6} onChange={setText} />
          )}
          <PickFile grow={!!svg} accept=".svg,image/svg+xml" label={svg ? 'Choose another SVG' : 'Upload SVG'} onFile={open} />
          <div role="group" aria-label="Examples" className="flex flex-wrap items-center gap-2">
            {EXAMPLES.map((ex) => (
              <button key={ex.file} type="button" aria-pressed={svg !== null && svgName === ex.label} aria-label={`Example: ${ex.label}`} title={ex.label} onClick={() => loadExample(ex)} className={`grid h-[46px] w-[46px] place-items-center rounded-[3px] border-2 bg-[#181820] hover:border-brutal-neon-cyan ${svg !== null && svgName === ex.label ? 'border-brutal-neon-cyan' : 'border-[#181820]'}`}>
                <img src={`/${ex.file}`} alt="" width={30} height={30} loading="lazy" />
              </button>
            ))}
          </div>
        </>
      }
      settings={profile ? <LayerEditor key={svgName} profile={profile} ovr={overrides} onChange={patchLayer} /> : <Choice label="Material" value={preset} options={PRESET_OPTIONS} onChange={setPreset} />}
      more={svg && <Choice label="3D model quality" value={exportQuality} options={[{ id: 'high', name: 'Fine', hint: 'Rebuilds the curves for a crisp model' }, { id: 'draft', name: 'Fast', hint: 'Same detail as the preview' }]} onChange={setExportQuality} />}
    >
      <WebGLBoundary>
        <Suspense fallback={<Empty title="Loading the 3D engine…" />}>
          {svg ? (
            <LayeredSvg3D key={svgName} svg={svg} overrides={committed} registerCanvas={onCanvas} registerScene={onScene} />
          ) : (
            <Svg3D key={preset} text={text.trim() || 'CW'} preset={preset} width="100%" height="100%" zoom={6} registerCanvas={onCanvas} registerScene={onScene} />
          )}
        </Suspense>
      </WebGLBoundary>
    </ToolShell>
  );
}
