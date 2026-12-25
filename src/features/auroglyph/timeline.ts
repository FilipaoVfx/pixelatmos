/** Output frame, in pixels. Vertical video for TikTok, Reels and Shorts. */
export const WIDTH = 1080;
export const HEIGHT = 1920;

/** Clip length in seconds. It ends on the picture it starts with, so it loops cleanly. */
export const DURATION = 8;
/** The moment that best represents the finished effect. */
export const FINAL_TIME = 5.6;

export const PHASES = [
  { label: 'Original', start: 0, jump: 0.3 },
  { label: 'Sweep', start: 1.6, jump: 1.6 },
  { label: 'Density', start: 2.8, jump: 2.8 },
  { label: 'Final', start: 5.25, jump: 5.3 },
] as const;

/** Characters per row. Stops at 120 so letters survive video compression. */
const STEPS = [24, 40, 60, 80, 100, 120];
const CELL_RATIO = 5 / 3;

const ease = (x: number) => x * x * (3 - 2 * x);

/** Position of the sweep that turns the picture into characters: below 0 nothing, above 1.55 everything. */
export function sweepAt(t: number): number {
  if (t < 1.6) return -0.3;
  if (t < 2.8) return -0.05 + 1.55 * ease((t - 1.6) / 1.2);
  if (t < 7.3) return 1.6;
  return 1.5 - 1.8 * ease((t - 7.3) / 0.7);
}

export function columnsAt(t: number): number {
  if (t < 2.8) return STEPS[0];
  if (t > 7.3) return STEPS[STEPS.length - 1];
  return STEPS[Math.min(STEPS.length - 1, 1 + Math.floor((t - 2.8) / 0.49))];
}

/** Characters across a frame of any width, for letters of one size. */
export const LETTERS = { large: 60, medium: 90, small: 120 } as const;
export type Letters = keyof typeof LETTERS;
export const columnsFor = (letters: Letters, width: number) => Math.round((LETTERS[letters] * width) / WIDTH);

/** A whole video starts as it is and turns into characters in just over a second. */
export const REVEAL = 1.3;
export const revealAt = (t: number) => (t >= REVEAL ? 1.6 : -0.05 + 1.6 * ease(t / REVEAL));

/** The largest frame with the picture's own shape: at most 1920 on one side and 1080 on the other. */
export function frameFor(w: number, h: number): [number, number] {
  const k = Math.min(1920 / Math.max(w, h), 1080 / Math.min(w, h));
  return [Math.max(2, Math.round((w * k) / 2) * 2), Math.max(2, Math.round((h * k) / 2) * 2)];
}

/** How many characters are really on screen at time t. */
export function symbolsAt(t: number): number {
  return symbols(columnsAt(t), sweepAt(t), WIDTH, HEIGHT);
}
export function symbols(cols: number, sweep: number, width: number, height: number): number {
  const cw = width / cols;
  const ch = cw * CELL_RATIO;
  const rows = Math.ceil(height / ch - 1e-6);
  if (sweep > 1.55) return cols * rows;
  if (sweep < 0) return 0;
  let n = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (((y + 0.5) * ch) / height + (((x + 0.5) * cw) / width) * 0.25 < sweep) n++;
    }
  }
  return n;
}
