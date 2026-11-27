/**
 * Fictional Formula Student style autocross circuit used to drive the
 * simulation. A closed Catmull-Rom spline is resampled to 1 m steps; local
 * curvature gives a corner speed limit and a backward braking pass yields the
 * speed profile the scripted driver follows.
 */

const CTRL: [number, number][] = [
  [0, 0], [110, 0], [170, 4], [196, 24], [192, 50], [166, 58], [140, 72],
  [138, 100], [160, 116], [196, 112], [226, 96], [262, 104], [276, 136],
  [258, 166], [222, 176], [196, 200], [204, 232], [184, 258], [140, 262],
  [112, 238], [96, 204], [70, 214], [44, 246], [10, 250], [-14, 222],
  [-4, 188], [28, 168], [30, 136], [0, 116], [-30, 92], [-36, 50], [-24, 14],
];

export const TRACK_LENGTH = 1000; // m
const A_LAT = 13.2; // m/s² cornering grip (~1.35 g)
const A_BRAKE = 11.5; // m/s² planned braking
const V_MAX = 31; // m/s

function catmull(p0: number[], p1: number[], p2: number[], p3: number[], t: number) {
  const t2 = t * t;
  const t3 = t2 * t;
  const f = (a: number, b: number, c: number, d: number) =>
    0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])];
}

function build() {
  const n = CTRL.length;
  const dense: number[][] = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 60; j++) {
      dense.push(catmull(CTRL[(i - 1 + n) % n], CTRL[i], CTRL[(i + 1) % n], CTRL[(i + 2) % n], j / 60));
    }
  }
  dense.push(dense[0]);
  const cum = [0];
  for (let i = 1; i < dense.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  }
  const rawLen = cum[cum.length - 1];
  const scale = TRACK_LENGTH / rawLen;

  const N = TRACK_LENGTH;
  const x = new Float32Array(N);
  const y = new Float32Array(N);
  let seg = 0;
  for (let k = 0; k < N; k++) {
    const d = k / scale;
    while (seg < cum.length - 2 && cum[seg + 1] < d) seg++;
    const t = (d - cum[seg]) / (cum[seg + 1] - cum[seg] || 1);
    x[k] = (dense[seg][0] + (dense[seg + 1][0] - dense[seg][0]) * t) * scale;
    y[k] = (dense[seg][1] + (dense[seg + 1][1] - dense[seg][1]) * t) * scale;
  }

  // signed curvature via circumcircle of points ±6 m apart
  const raw = new Float32Array(N);
  const H = 6;
  for (let k = 0; k < N; k++) {
    const a = (k - H + N) % N;
    const c = (k + H) % N;
    const abx = x[k] - x[a], aby = y[k] - y[a];
    const bcx = x[c] - x[k], bcy = y[c] - y[k];
    const cax = x[a] - x[c], cay = y[a] - y[c];
    const cross = abx * bcy - aby * bcx;
    const den = Math.hypot(abx, aby) * Math.hypot(bcx, bcy) * Math.hypot(cax, cay);
    raw[k] = den > 0 ? (2 * cross) / den : 0;
  }
  const kappa = new Float32Array(N);
  const W = 5;
  for (let k = 0; k < N; k++) {
    let s = 0;
    for (let j = -W; j <= W; j++) s += raw[(k + j + N) % N];
    kappa[k] = s / (2 * W + 1);
  }

  const vCorner = new Float32Array(N);
  for (let k = 0; k < N; k++) {
    const kk = Math.abs(kappa[k]);
    vCorner[k] = kk > 1e-5 ? Math.min(V_MAX, Math.sqrt(A_LAT / kk)) : V_MAX;
  }
  const vAllowed = Float32Array.from(vCorner);
  for (let pass = 0; pass < 2; pass++) {
    for (let k = N - 1; k >= 0; k--) {
      const next = vAllowed[(k + 1) % N];
      vAllowed[k] = Math.min(vCorner[k], Math.sqrt(next * next + 2 * A_BRAKE));
    }
  }

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let k = 0; k < N; k++) {
    minX = Math.min(minX, x[k]); maxX = Math.max(maxX, x[k]);
    minY = Math.min(minY, y[k]); maxY = Math.max(maxY, y[k]);
  }

  return {
    length: N,
    x,
    y,
    kappa,
    vAllowed,
    sectors: [Math.round(N / 3), Math.round((2 * N) / 3)] as [number, number],
    bounds: { minX, maxX, minY, maxY },
  };
}

export const TRACK = build();

export const trackIndex = (dist: number) => {
  const N = TRACK.length;
  return ((Math.floor(dist) % N) + N) % N;
};
