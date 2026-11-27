/**
 * Projective transform mapping the rectangle (0,0)-(w,h) onto an arbitrary
 * quad (TL, TR, BR, BL). Used to place the rendered screen into the display
 * opening of a perspective photo. Returns the 3×3 matrix (row-major).
 */
export type Pt = [number, number];

export function rectToQuad(w: number, h: number, q: [Pt, Pt, Pt, Pt]): number[] {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  let a: number, b: number, c: number, d: number, e: number, f: number, g: number, hh: number;
  if (Math.abs(dx3) < 1e-9 && Math.abs(dy3) < 1e-9) {
    // affine
    a = x1 - x0; b = x3 - x0; c = x0;
    d = y1 - y0; e = y3 - y0; f = y0;
    g = 0; hh = 0;
  } else {
    const det = dx1 * dy2 - dx2 * dy1;
    g = (dx3 * dy2 - dx2 * dy3) / det;
    hh = (dx1 * dy3 - dx3 * dy1) / det;
    a = x1 - x0 + g * x1; b = x3 - x0 + hh * x3; c = x0;
    d = y1 - y0 + g * y1; e = y3 - y0 + hh * y3; f = y0;
  }
  // unit square → quad, pre-scaled so input is in rect pixels
  return [a / w, b / h, c, d / w, e / h, f, g / w, hh / h, 1];
}

export function applyH(m: number[], x: number, y: number): Pt {
  const W = m[6] * x + m[7] * y + m[8];
  return [(m[0] * x + m[1] * y + m[2]) / W, (m[3] * x + m[4] * y + m[5]) / W];
}

/** CSS matrix3d() (column-major) for a 2D homography; use transform-origin 0 0. */
export function toMatrix3d(m: number[]): string {
  const v = [m[0], m[3], 0, m[6], m[1], m[4], 0, m[7], 0, 0, 1, 0, m[2], m[5], 0, m[8]];
  return `matrix3d(${v.map((x) => +x.toFixed(10)).join(',')})`;
}
