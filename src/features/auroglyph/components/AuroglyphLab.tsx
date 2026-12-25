import { useCallback, useEffect, useRef, useState } from 'react';
import { AuroglyphEngine, RecordingCancelled, RecordingUnsupported, type Framing, type Media } from '../engine';
import { convertVideo, MAX_SECONDS } from '../convert';
import { track } from '../../../lib/track';
import { cleanWord, MAX_WORD } from '../text';
import { ToolShell, type SaveItem } from '../../../components/tool/ToolShell';
import { Choice, plain, Toggle, WordField } from '../../../components/tool/controls';
import { DURATION, FINAL_TIME, HEIGHT, type Letters, PHASES, WIDTH } from '../timeline';

type Source = 'word' | 'camera' | 'photo' | 'video';

const LOOKS = ['Color', 'Amber', 'Heat', 'Ink'].map((name, id) => ({ id, name }));
const DEFAULT_WORD = 'SIGNAL';
const FRAMING: Framing = { own: true, whole: true, letters: 'small', reveal: true, isolate: false };
const LETTER_SIZES: { id: Letters; name: string }[] = [{ id: 'small', name: 'Small' }, { id: 'medium', name: 'Medium' }, { id: 'large', name: 'Large' }];
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;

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
  const photoRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<File | null>(null);
  const abortRef = useRef<AbortController | null>(null);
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
  const [framing, setFraming] = useState<Framing>(FRAMING);
  const [shape, setShape] = useState<[number, number]>([WIDTH, HEIGHT]);
  const [length, setLength] = useState(0);
  /** 0..1 while a whole video is being converted. */
  const [progress, setProgress] = useState<number | null>(null);
  const whole = source === 'video' && framing.whole;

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
    engine.onShape = (w, h) => setShape([w, h]);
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
      abortRef.current?.abort();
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

  const frameAs = (next: Source, f: Framing) => {
    // Names and the camera keep the vertical frame they were made for.
    engineRef.current?.setFraming({ ...f, own: f.own && (next === 'photo' || next === 'video'), whole: f.whole && next === 'video' });
  };
  const reframe = (patch: Partial<Framing>) => {
    const next = { ...framing, ...patch };
    setFraming(next);
    frameAs(source, next);
    changed();
  };

  const showMedia = (next: Source, media: Media | null) => {
    mediaRef.current = media;
    play(true);
    frameAs(next, framing);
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
    const film = file.type.startsWith('video/') || /\.(mp4|mov|webm|m4v)$/i.test(file.name);
    setBusy(true);
    const url = URL.createObjectURL(file);
    try {
      let media: Media;
      if (film) {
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
      fileRef.current = file;
      setLength(media instanceof HTMLVideoElement && Number.isFinite(media.duration) ? media.duration : 0);
      showMedia(film ? 'video' : 'photo', media);
      track('auroglyph_file');
    } catch {
      URL.revokeObjectURL(url);
      setMessage(film ? 'This browser cannot open that video. Try an MP4 (H.264).' : 'That file could not be opened. Try a JPG, PNG or MP4.');
    } finally {
      setBusy(false);
    }
  };

  const convert = async () => {
    const engine = engineRef.current;
    const video = mediaRef.current;
    const file = fileRef.current;
    if (!engine || !file || !(video instanceof HTMLVideoElement)) return;
    const job = new AbortController();
    abortRef.current = job;
    setClip(null);
    setRecording(true);
    setProgress(0);
    setMessage('Converting your video. Keep this page open.');
    try {
      const made = await convertVideo({ engine, video, file, signal: job.signal, onProgress: setProgress });
      const out = new File([made.blob], `${file.name.replace(/\.\w+$/, '') || 'video'}-auroglyph.${made.extension}`, { type: made.blob.type });
      setClip(out);
      track('auroglyph_record');
      setMessage(`Your video is ready: ${clock(made.seconds)}, ${made.sound ? 'with sound' : 'no sound in the original'}, ${(out.size / 1048576).toFixed(1)} MB.`);
    } catch (e) {
      if (!(e instanceof RecordingCancelled)) console.error(e);
      if (e instanceof RecordingCancelled) setMessage('Conversion stopped.');
      else if (e instanceof RecordingUnsupported) setMessage('This browser cannot write video. Try Chrome, Edge or a recent Safari.');
      else setMessage('The video could not be converted. Try an MP4 (H.264), or a shorter one.');
    } finally {
      abortRef.current = null;
      setProgress(null);
      setRecording(false);
      if (engineRef.current && mediaRef.current === video) void video.play().catch(() => {});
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

  const pick = (on: boolean) => `${plain} !px-2 border-2 sm:!px-4 ${on ? 'border-brutal-neon-cyan !bg-[#003d3f] text-brutal-neon-cyan' : 'border-transparent'}`;
  const save: SaveItem[] = [
    ...(clip && shareable ? [{ name: 'Share the clip', run: share }] : []),
    ...(clip ? [{ name: 'Save the clip', note: clip.name.split('.').pop()!.toUpperCase(), run: saveClip }] : []),
    ...(whole ? [{ name: clip ? 'Convert again' : 'Convert the whole video', note: clock(Math.min(length, MAX_SECONDS)), run: convert }] : [{ name: clip ? 'Record again' : 'Record a clip', note: '8 seconds', run: record }]),
    { name: whole ? 'Save this frame' : 'Save as wallpaper', note: 'PNG', run: saveStill },
  ];

  return (
    <div data-clarity-mask="true">
      <ToolShell
        href="/auroglyph/"
        tall={shape[1] > shape[0]}
        save={save}
        saveLabel={progress !== null ? `Converting ${Math.round(progress * 100)}%` : recording ? 'Recording…' : clip ? (whole ? 'Your video is ready' : 'Your clip is ready') : whole ? 'Convert or save' : 'Save or share'}
        saveDisabled={locked}
        onDropFile={recording ? undefined : (file) => void openFile(file)}
        status={message || (source === 'word' ? 'Drag across the picture to move the light.' : '')}
        privacy="Your picture stays on your device."
        bring={
          <>
            <WordField label="Type your name" value={word} max={MAX_WORD} disabled={recording} onChange={(v) => { setWord(v); changed(); }} />
            <div role="group" aria-label="What to transform" className="grid w-full grid-cols-4 gap-2 sm:w-auto">
              <button type="button" disabled={locked} aria-pressed={source === 'word'} onClick={showWord} className={pick(source === 'word')}>Name</button>
              <button type="button" disabled={locked} aria-pressed={source === 'camera'} onClick={startCamera} className={pick(source === 'camera')}>Camera</button>
              <button type="button" disabled={locked} aria-pressed={source === 'photo'} onClick={() => photoRef.current?.click()} className={pick(source === 'photo')}>Photo</button>
              <button type="button" disabled={locked} aria-pressed={source === 'video'} onClick={() => videoRef.current?.click()} className={pick(source === 'video')}>Video</button>
            </div>
            <input ref={photoRef} type="file" accept="image/*" aria-label="Choose a photo" className="hidden" onChange={(e) => { void openFile(e.target.files?.[0]); e.target.value = ''; }} />
            <input ref={videoRef} type="file" accept="video/*" aria-label="Choose a video" className="hidden" onChange={(e) => { void openFile(e.target.files?.[0]); e.target.value = ''; }} />
            {progress !== null && <button type="button" onClick={() => abortRef.current?.abort()} className="min-h-[46px] rounded-[3px] border-2 border-[#ff0080] px-4 text-[15px] font-medium text-white hover:bg-[#ff0080]/20">Cancel</button>}
          </>
        }
        settings={
          <>
            {source === 'video' && <Choice label="Length" value={framing.whole ? 'whole' : 'clip'} disabled={recording} options={[{ id: 'whole', name: length ? `Whole video, ${clock(Math.min(length, MAX_SECONDS))}` : 'Whole video' }, { id: 'clip', name: '8 second clip' }]} onChange={(v) => reframe({ whole: v === 'whole' })} />}
            {(source === 'video' || source === 'photo') && <Choice label="Shape" value={framing.own ? 'own' : 'tall'} disabled={recording} options={[{ id: 'own', name: 'Same as mine' }, { id: 'tall', name: 'Vertical, for TikTok' }]} onChange={(v) => reframe({ own: v === 'own' })} />}
            {whole && <Choice label="Letters" value={framing.letters} disabled={recording} options={LETTER_SIZES} onChange={(letters) => reframe({ letters })} />}
            {whole && length > MAX_SECONDS && <p className="text-[14px] text-brutal-neon-yellow">Only the first {MAX_SECONDS / 60} minutes will be converted.</p>}
            <Choice label="Look" value={look} options={LOOKS} disabled={recording} onChange={(i) => { setLook(i); engineRef.current?.setLook(i); changed(); }} />
            <button type="button" disabled={recording} onClick={() => play(!playing)} className={plain}>{playing ? 'Pause' : 'Play'}</button>
            {source !== 'word' && <Toggle label="Write the picture with my name" on={spell} disabled={recording} onChange={(on) => { setSpell(on); engineRef.current?.setSpell(on); changed(); }} />}
          </>
        }
        more={<>{whole && <Toggle label="Start as the original, then turn into characters" on={framing.reveal} disabled={recording} onChange={(reveal) => reframe({ reveal })} />}{whole && <Toggle label="Fade the background behind the subject" on={framing.isolate} disabled={recording} onChange={(isolate) => reframe({ isolate })} />}<Toggle label="Show the symbol count and signature in the clip" on={signature} disabled={recording} onChange={(on) => { setSignature(on); engineRef.current?.setSignature(on); changed(); }} /></>}
      >
        <div className="flex h-full flex-col items-center justify-center gap-1 p-2">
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
            className="mx-auto block max-h-full min-h-0 max-w-full"
            style={{ aspectRatio: `${shape[0]} / ${shape[1]}`, touchAction: 'pan-y' }}
          />
          {progress !== null && <div aria-hidden="true" className="h-1.5 w-full shrink-0 bg-[#23232e]"><div className="h-full bg-brutal-neon-green" style={{ width: `${progress * 100}%` }} /></div>}
          <div className={`grid w-full max-w-[400px] shrink-0 grid-cols-4 gap-1 ${whole ? 'hidden' : ''}`} role="group" aria-label="Moments of the clip">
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
