import { useCallback, useEffect, useRef, useState } from 'react';
import { AuroglyphEngine, RecordingCancelled, RecordingUnsupported, type Media } from '../engine';
import { track } from '../../../lib/track';
import { cleanWord, MAX_WORD } from '../text';
import { ToolShell, type SaveItem } from '../../../components/tool/ToolShell';
import { Choice, plain, Toggle, WordField } from '../../../components/tool/controls';
import { DURATION, FINAL_TIME, HEIGHT, PHASES, WIDTH } from '../timeline';

type Source = 'word' | 'camera' | 'file';

const LOOKS = ['Color', 'Amber', 'Heat', 'Ink'].map((name, id) => ({ id, name }));
const DEFAULT_WORD = 'SIGNAL';

function makeVideo(): HTMLVideoElement {
  const v = document.createElement('video');
  v.muted = true;
  v.playsInline = true;
  v.loop = true;
  return v;
}

function cameraError(e: unknown): string {
  const name = e instanceof DOMException ? e.name : '';
  if (name === 'NotAllowedError') return 'Camera access is blocked. Allow it in your browser settings, or upload a photo.';
  if (name === 'NotFoundError') return 'No camera found. Upload a photo or video instead.';
  if (name === 'NotReadableError') return 'Another app is using the camera. Close it and try again.';
  return 'The camera is not available here. Upload a photo or video instead.';
}

function download(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 20_000);
}

function canShare(file: File): boolean {
  try {
    return !!navigator.canShare?.({ files: [file] });
  } catch {
    return false;
  }
}

export function AuroglyphLab() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<AuroglyphEngine | null>(null);
  const phaseRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const urlRef = useRef<string | null>(null);
  const mediaRef = useRef<Media | null>(null);
  const namedRef = useRef(false);

  const [unsupported, setUnsupported] = useState(false);
  const [word, setWord] = useState(DEFAULT_WORD);
  const [source, setSource] = useState<Source>('word');
  const [spell, setSpell] = useState(false);
  const [look, setLook] = useState(0);
  const [signature, setSignature] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [clip, setClip] = useState<File | null>(null);
  const [message, setMessage] = useState('');

  const releaseMedia = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (mediaRef.current instanceof HTMLVideoElement) mediaRef.current.pause();
    mediaRef.current = null;
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
  }, []);

  useEffect(() => {
    if (!canvasRef.current) return;
    let engine: AuroglyphEngine;
    try {
      engine = new AuroglyphEngine(canvasRef.current, DEFAULT_WORD);
    } catch (e) {
      console.error(e);
      setUnsupported(true);
      return;
    }
    engineRef.current = engine;
    track('auroglyph_open');
    engine.onFrame = (time) => {
      PHASES.forEach((phase, i) => {
        const end = PHASES[i + 1]?.start ?? DURATION;
        const progress = Math.max(0, Math.min(1, (time - phase.start) / (end - phase.start)));
        phaseRefs.current[i]?.style.setProperty('--progress', `${progress * 100}%`);
      });
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      engine.setPlaying(false);
      engine.seek(FINAL_TIME);
      setPlaying(false);
    }
    void document.fonts?.ready.then(() => {
      if (engineRef.current === engine) engine.refreshText();
    });
    return () => {
      engine.destroy();
      engineRef.current = null;
      releaseMedia();
    };
  }, [releaseMedia]);

  useEffect(() => {
    const clean = cleanWord(word);
    if (!clean) return;
    const timer = setTimeout(() => {
      engineRef.current?.setWord(clean);
      if (clean !== DEFAULT_WORD && !namedRef.current) {
        namedRef.current = true; // once per visit, and never the name itself
        track('auroglyph_name');
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [word]);

  // A finished clip belongs to the settings it was recorded with.
  const changed = () => {
    setClip(null);
    setMessage('');
  };

  const play = (on: boolean) => {
    engineRef.current?.setPlaying(on);
    setPlaying(on);
  };

  const showMedia = (next: Source, media: Media | null) => {
    mediaRef.current = media;
    play(true);
    engineRef.current?.setMedia(media, next === 'camera');
    setSource(next);
    changed();
  };

  const showWord = () => {
    releaseMedia();
    showMedia('word', null);
  };

  const startCamera = async () => {
    setBusy(true);
    let stream: MediaStream | null = null;
    try {
      if (!navigator.mediaDevices) throw new Error('unavailable');
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      const video = makeVideo();
      video.srcObject = stream;
      await video.play();
      if (!engineRef.current) throw new Error('closed');
      releaseMedia();
      streamRef.current = stream;
      showMedia('camera', video);
      track('auroglyph_camera');
    } catch (e) {
      stream?.getTracks().forEach((t) => t.stop());
      setMessage(cameraError(e));
    } finally {
      setBusy(false);
    }
  };

  const openFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    const url = URL.createObjectURL(file);
    try {
      let media: Media;
      if (file.type.startsWith('video/')) {
        media = makeVideo();
        media.src = url;
        await media.play();
      } else {
        media = new Image();
        media.src = url;
        await media.decode();
      }
      releaseMedia();
      urlRef.current = url;
      showMedia('file', media);
      track('auroglyph_file');
    } catch {
      URL.revokeObjectURL(url);
      setMessage('That file could not be opened. Try a JPG, PNG or MP4.');
    } finally {
      setBusy(false);
    }
  };

  const record = async () => {
    const engine = engineRef.current;
    if (!engine) return;
    setClip(null);
    setRecording(true);
    setMessage('Recording 8 seconds. Keep this page open.');
    try {
      const made = await engine.record();
      const file = new File([made.blob], `auroglyph.${made.extension}`, { type: made.blob.type });
      setClip(file);
      track('auroglyph_record');
      setMessage(`Your clip is ready: ${(file.size / 1048576).toFixed(1)} MB, ${made.extension.toUpperCase()}.`);
    } catch (e) {
      if (e instanceof RecordingCancelled) setMessage('Recording stopped because you left the page. Record again.');
      else if (e instanceof RecordingUnsupported) setMessage('This browser cannot record video. Try Chrome, Edge or a recent Safari.');
      else setMessage('Recording failed. Try again.');
    } finally {
      setRecording(false);
    }
  };

  const share = async () => {
    if (!clip) return;
    try {
      await navigator.share({ files: [clip] });
      track('auroglyph_share');
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) setMessage('Sharing did not work here. Save the clip instead.');
    }
  };

  const saveClip = () => {
    if (!clip) return;
    download(clip);
    track('auroglyph_save_clip');
  };

  const saveStill = async () => {
    try {
      const blob = await engineRef.current?.snapshot();
      if (!blob) return;
      download(new File([blob], 'auroglyph.png', { type: 'image/png' }));
      track('auroglyph_save_wallpaper');
    } catch {
      setMessage('The image could not be created. Try again.');
    }
  };

  const aim = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (source !== 'word') return;
    const r = e.currentTarget.getBoundingClientRect();
    engineRef.current?.setLamp({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height });
  };
  const releaseLamp = () => engineRef.current?.setLamp(null);

  if (unsupported) {
    return (
      <p role="alert" className="border-2 border-brutal-neon-pink p-5 font-mono text-sm text-gray-200">
        Auroglyph needs WebGL2, which is off or missing in this browser. Open this page in a current version of Chrome, Edge, Firefox or Safari.
      </p>
    );
  }

  const locked = recording || busy;
  const shareable = !!clip && canShare(clip);

  const pick = (on: boolean) => `${plain} border-2 ${on ? 'border-brutal-neon-cyan !bg-[#003d3f] text-brutal-neon-cyan' : 'border-transparent'}`;
  const save: SaveItem[] = [
    ...(clip && shareable ? [{ name: 'Share the clip', run: share }] : []),
    ...(clip ? [{ name: 'Save the clip', note: clip.name.split('.').pop()!.toUpperCase(), run: saveClip }] : []),
    { name: clip ? 'Record again' : 'Record a clip', note: '8 seconds', run: record },
    { name: 'Save as wallpaper', note: 'PNG', run: saveStill },
  ];

  return (
    <div data-clarity-mask="true">
      <ToolShell
        href="/auroglyph/"
        tall
        save={save}
        saveLabel={recording ? 'Recording…' : clip ? 'Your clip is ready' : 'Save or share'}
        saveDisabled={locked}
        onDropFile={recording ? undefined : (file) => void openFile(file)}
        status={message || (source === 'word' ? 'Drag across the picture to move the light.' : '')}
        privacy="Your picture stays on your device."
        bring={
          <>
            <WordField label="Type your name" value={word} max={MAX_WORD} disabled={recording} onChange={(v) => { setWord(v); changed(); }} />
            <div role="group" aria-label="What to transform" className="flex flex-1 gap-2 sm:flex-none">
              <button type="button" disabled={locked} aria-pressed={source === 'word'} onClick={showWord} className={`${pick(source === 'word')} flex-1 whitespace-nowrap`}>3D name</button>
              <button type="button" disabled={locked} aria-pressed={source === 'camera'} onClick={startCamera} className={`${pick(source === 'camera')} flex-1`}>Camera</button>
              <button type="button" disabled={locked} aria-pressed={source === 'file'} onClick={() => fileRef.current?.click()} className={`${pick(source === 'file')} flex-1 whitespace-nowrap`}>Photo<span className="max-[420px]:hidden"> or video</span></button>
            </div>
            <input ref={fileRef} type="file" accept="image/*,video/*" aria-label="Choose a photo or video" className="hidden" onChange={(e) => { void openFile(e.target.files?.[0]); e.target.value = ''; }} />
          </>
        }
        settings={
          <>
            <Choice label="Look" value={look} options={LOOKS} disabled={recording} onChange={(i) => { setLook(i); engineRef.current?.setLook(i); changed(); }} />
            <button type="button" disabled={recording} onClick={() => play(!playing)} className={plain}>{playing ? 'Pause' : 'Play'}</button>
            {source !== 'word' && <Toggle label="Write the picture with my name" on={spell} disabled={recording} onChange={(on) => { setSpell(on); engineRef.current?.setSpell(on); changed(); }} />}
          </>
        }
        more={<Toggle label="Show the symbol count and signature in the clip" on={signature} disabled={recording} onChange={(on) => { setSignature(on); engineRef.current?.setSignature(on); changed(); }} />}
      >
        <div className="flex h-full flex-col items-center gap-1 p-2">
          <canvas
            ref={canvasRef}
            width={WIDTH}
            height={HEIGHT}
            role="img"
            aria-label="Live preview: the picture turns into glowing characters"
            onPointerMove={aim}
            onPointerDown={aim}
            onPointerLeave={releaseLamp}
            onPointerCancel={releaseLamp}
            className="block min-h-0 max-w-full flex-1"
            style={{ aspectRatio: '9 / 16', touchAction: 'pan-y' }}
          />
          <div className="grid w-full max-w-[400px] shrink-0 grid-cols-4 gap-1" role="group" aria-label="Moments of the clip">
            {PHASES.map((phase, i) => (
              <button key={phase.label} ref={(el) => { phaseRefs.current[i] = el; }} type="button" disabled={recording} onClick={() => engineRef.current?.seek(phase.jump)} className="min-h-[40px] touch-manipulation text-left text-[13px] text-gray-300 hover:text-white">
                <span aria-hidden="true" className="mb-1 block h-1" style={{ background: 'linear-gradient(90deg, #00fff9 var(--progress, 0%), #34344f var(--progress, 0%))' }} />
                {phase.label}
              </button>
            ))}
          </div>
        </div>
      </ToolShell>
    </div>
  );
}
