export type Corner = [number, number];
/** Top left, top right, bottom right, bottom left, as fractions of the screen. */
export type Quad = [Corner, Corner, Corner, Corner];

export const FULL: Quad = [[0, 0], [1, 0], [1, 1], [0, 1]];

/** Perspective that sends the unit square to the quad (Heckbert). Rows a b c / d e f / g h 1. */
export function squareToQuad([p0, p1, p2, p3]: Quad): number[] {
  const dx1 = p1[0] - p2[0];
  const dx2 = p3[0] - p2[0];
  const dy1 = p1[1] - p2[1];
  const dy2 = p3[1] - p2[1];
  const sx = p0[0] - p1[0] + p2[0] - p3[0];
  const sy = p0[1] - p1[1] + p2[1] - p3[1];
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det;
  const h = (dx1 * sy - sx * dy1) / det;
  return [
    p1[0] - p0[0] + g * p1[0], p3[0] - p0[0] + h * p3[0], p0[0],
    p1[1] - p0[1] + g * p1[1], p3[1] - p0[1] + h * p3[1], p0[1],
    g, h, 1,
  ];
}

/** Every corner must turn the same way, or the picture would fold over itself. */
export function isUsable(quad: Quad): boolean {
  return quad.every((p, i) => {
    const q = quad[(i + 1) % 4];
    const r = quad[(i + 2) % 4];
    return (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]) > 0.002;
  });
}

/** CSS transform (origin 0 0) that fits a width × height box to the quad. */
export function cssMatrix(quad: Quad, width: number, height: number): string {
  const [a, b, c, d, e, f, g, h] = squareToQuad(quad);
  const m = [
    a, (d * height) / width, 0, g / width,
    (b * width) / height, e, 0, h / height,
    0, 0, 1, 0,
    c * width, f * height, 0, 1,
  ];
  return `matrix3d(${m.map((v) => +v.toFixed(8)).join(',')})`;
}
