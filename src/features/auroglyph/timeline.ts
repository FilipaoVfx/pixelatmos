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

/** How many characters are really on screen at time t. */
export function symbolsAt(t: number): number {
  const cols = columnsAt(t);
  const cw = WIDTH / cols;
  const ch = cw * CELL_RATIO;
  const rows = Math.ceil(HEIGHT / ch - 1e-6);
  const sweep = sweepAt(t);
  if (sweep > 1.55) return cols * rows;
  if (sweep < 0) return 0;
  let n = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (((y + 0.5) * ch) / HEIGHT + (((x + 0.5) * cw) / WIDTH) * 0.25 < sweep) n++;
    }
  }
  return n;
}
