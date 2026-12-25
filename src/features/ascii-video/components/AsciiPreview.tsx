import { useCallback, useEffect, useRef, useState } from 'react';
import { FramePlayer } from '../core/frame-render';

/** Plays the drawn frames, sized so the whole picture always fits. */
export function AsciiPreview({ frames, fps }: { frames: string[]; fps: number }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const playerRef = useRef<FramePlayer | null>(null);
  const onFrame = useCallback((_: string, i: number) => setIndex(i), []);

  useEffect(() => {
    const player = new FramePlayer(frames, fps, onFrame);
    playerRef.current = player;
    player.play();
    setPlaying(true);
    return () => player.destroy();
  }, [frames, fps, onFrame]);

  const toggle = () => {
    playerRef.current?.toggle();
    setPlaying(!!playerRef.current?.isPlaying());
  };
  const lines = frames[0].replace(/\n+$/, '').split('\n');
  const cols = Math.max(...lines.map((l) => l.length), 1);

  return (
    <div className="flex h-full flex-col">
      <div className="grid min-h-0 flex-1 place-items-center overflow-hidden" style={{ containerType: 'size' }}>
        <pre
          role="img"
          aria-label="Your video drawn with characters"
          className="m-0 whitespace-pre font-bold text-brutal-neon-green"
          style={{ fontFamily: '"Courier New", Courier, monospace', fontSize: `min(calc(100cqw / ${(cols * 0.602).toFixed(2)}), calc(100cqh / ${(lines.length * 1.1).toFixed(2)}))`, lineHeight: 1.1 }}
        >
          {frames[Math.min(index, frames.length - 1)]}
        </pre>
      </div>
      <div className="flex items-center gap-3 border-t-2 border-[#23232e] bg-[#0d0d12] px-3 py-2 text-[13px] text-gray-300">
        <button type="button" onClick={toggle} className="min-h-[36px] rounded-[3px] bg-[#23232e] px-4 text-[14px] font-semibold text-white hover:bg-[#31313f]">{playing ? 'Pause' : 'Play'}</button>
        <input type="range" aria-label="Frame" min={0} max={frames.length - 1} value={index} onChange={(e) => playerRef.current?.seekTo(Number(e.target.value))} className="min-w-0 flex-1 accent-brutal-neon-green" />
        <span className="shrink-0">{index + 1} of {frames.length}</span>
      </div>
    </div>
  );
}
