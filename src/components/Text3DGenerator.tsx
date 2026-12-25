import { useRef, useState } from 'react';
import { Svg3D, PRESETS, exportCanvasPng, exportSceneGlb, type PresetName } from '@filipaovfx/svg3d';
import { ToolShell } from './tool/ToolShell';
import { Choice, WordField } from './tool/controls';
import { WebGLBoundary } from './tool/WebGLBoundary';

const MATERIALS = (Object.keys(PRESETS) as PresetName[]).map((id) => ({ id, name: id[0].toUpperCase() + id.slice(1) }));

/** A word or wordmark as a 3D asset: the 3D Lab's text mode as a focused tool. */
export default function Text3DGenerator() {
  const [text, setText] = useState('LOGO');
  const [preset, setPreset] = useState<PresetName>('neon');
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<unknown>(null);
  const slug = text.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'text';

  const savePng = () => { if (canvasRef.current) exportCanvasPng(canvasRef.current, `pixelatmos-${slug}-3d.png`); };
  const saveGlb = async () => {
    setError('');
    try {
      await exportSceneGlb(sceneRef.current, `pixelatmos-${slug}-3d.glb`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The 3D model could not be saved.');
    }
  };

  return (
    <ToolShell
      href="/3d-text-generator/"
      saveDisabled={!ready}
      save={[{ name: 'Picture', note: 'PNG', run: savePng }, { name: '3D model', note: 'GLB', run: saveGlb }]}
      error={error}
      bring={<WordField label="Your word" value={text} max={12} onChange={setText} />}
      status="Drag to turn it. Scroll to zoom."
      settings={<Choice label="Material" value={preset} options={MATERIALS} onChange={setPreset} />}
    >
      <WebGLBoundary>
        <Svg3D
          key={preset}
          text={text.trim() || 'LOGO'}
          preset={preset}
          width="100%"
          height="100%"
          zoom={5.4}
          registerCanvas={(c: HTMLCanvasElement) => { canvasRef.current = c; setReady(true); }}
          registerScene={(s: unknown) => { sceneRef.current = s; }}
        />
      </WebGLBoundary>
    </ToolShell>
  );
}
