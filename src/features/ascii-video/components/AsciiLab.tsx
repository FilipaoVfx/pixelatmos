import { useEffect, useRef, useState } from 'react';
import { ToolShell } from '../../../components/tool/ToolShell';
import { Choice, PickFile, Range, Toggle } from '../../../components/tool/controls';
import { useAsciiGenerator } from '../hooks/useAsciiGenerator';
import { CHARSETS, type CharsetName } from '../utils/charset';
import { exportHtml, exportJson, exportTxt } from '../utils/export';
import { PRESETS } from '../utils/presets';
import { AsciiPreview } from './AsciiPreview';
import { AsciiShowcase } from './AsciiShowcase';

const WORKING: Record<string, string> = { validating: 'Checking the video', extracting: 'Reading frames', converting: 'Drawing with characters' };
const CHARACTERS = (Object.keys(CHARSETS) as CharsetName[]).map((id) => ({ id, name: id[0].toUpperCase() + id.slice(1) }));
const LOOKS = PRESETS.map((p) => ({ id: p.name, name: p.name, hint: p.description }));

export function AsciiLab() {
  const { state, config, setConfig, generate, cancel, reset } = useAsciiGenerator();
  const [file, setFile] = useState<File | null>(null);
  const working = state.status in WORKING;
  const done = state.frames.length > 0;
  const set = (patch: Partial<typeof config>) => setConfig({ ...config, ...patch });

  const drawn = useRef(config);
  const open = (next: File) => { drawn.current = config; setFile(next); void generate(next); };
  // Changing a setting redraws the same video, once the visitor stops moving it.
  useEffect(() => {
    if (!file || drawn.current === config) return;
    const timer = setTimeout(() => { drawn.current = config; void generate(file); }, 450);
    return () => clearTimeout(timer);
  }, [config, file, generate]);

  const look = PRESETS.find((p) => (Object.keys(p.patch) as (keyof typeof p.patch)[]).every((k) => p.patch[k] === config[k]))?.name;
  const { frames, fps } = state;

  return (
    <ToolShell
      href="/ascii-lab/"
      saveDisabled={!done || working}
      save={[
        { name: 'Web page that plays it', note: 'HTML', run: () => exportHtml(frames, fps) },
        { name: 'Plain text', note: 'TXT', run: () => exportTxt(frames) },
        { name: 'Frames as data', note: 'JSON', run: () => exportJson(frames, fps) },
      ]}
      onDropFile={open}
      error={state.status === 'error' ? state.error : ''}
      status={working ? `${WORKING[state.status]}: ${Math.round(state.progress)}%` : done ? '' : 'MP4 or WebM, up to 10 seconds and 25 MB. You can also drop it on the picture.'}
      privacy="Runs in your browser. Your video never leaves your device."
      bring={
        <>
          <PickFile grow accept="video/mp4,video/webm" label={file ? 'Choose another video' : 'Choose a video'} onFile={open} />
          {working && <button type="button" onClick={() => { cancel(); setFile(null); }} className="min-h-[46px] rounded-[3px] border-2 border-[#ff0080] px-4 text-[15px] font-medium text-white hover:bg-[#ff0080]/20">Cancel</button>}
          {done && !working && <button type="button" onClick={() => { reset(); setFile(null); }} className="min-h-[46px] rounded-[3px] bg-[#181820] px-4 text-[15px] font-medium text-white hover:bg-[#23232e]">Start over</button>}
        </>
      }
      settings={
        <>
          <Choice label="Look" value={look} options={LOOKS} onChange={(id) => set(PRESETS.find((p) => p.name === id)!.patch)} />
          <Range label="Detail" min={40} max={200} step={10} value={config.width} show={`${config.width} columns`} onChange={(width) => set({ width })} />
          <Range label="Brightness" min={-0.5} max={0.5} step={0.05} value={config.brightness} show={config.brightness.toFixed(2)} onChange={(brightness) => set({ brightness })} />
          <Range label="Contrast" min={0.5} max={2} step={0.05} value={config.contrast} show={config.contrast.toFixed(2)} onChange={(contrast) => set({ contrast })} />
          <Toggle label="Invert" on={config.invert} onChange={(invert) => set({ invert })} />
        </>
      }
      more={
        <>
          <Choice label="Characters" value={(Object.entries(CHARSETS).find(([, v]) => v === config.charset)?.[0] ?? 'standard') as CharsetName} options={CHARACTERS} onChange={(id) => set({ charset: CHARSETS[id] })} />
          <Range label="Frames per second" min={2} max={12} value={config.fps} onChange={(fps) => set({ fps })} />
          <Range label="Gamma" min={0.5} max={2.5} step={0.05} value={config.gamma} show={config.gamma.toFixed(2)} onChange={(gamma) => set({ gamma })} />
          <Toggle label="Dither" on={config.dither} onChange={(dither) => set({ dither })} />
          <Toggle label="Trace edges" on={config.edges} onChange={(edges) => set({ edges })} />
          <Range label="Edge sensitivity" min={0.1} max={0.9} step={0.02} value={config.edgeThreshold} show={config.edgeThreshold.toFixed(2)} disabled={!config.edges} onChange={(edgeThreshold) => set({ edgeThreshold })} />
        </>
      }
    >
      {done ? <AsciiPreview frames={frames} fps={fps} /> : <div className="grid h-full content-center overflow-hidden p-3"><AsciiShowcase /></div>}
      {working && <div aria-hidden="true" className="absolute inset-x-0 bottom-0 z-10 h-1.5 bg-[#23232e]"><div className="h-full bg-brutal-neon-green transition-[width]" style={{ width: `${state.progress}%` }} /></div>}
    </ToolShell>
  );
}
