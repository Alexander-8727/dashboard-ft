/** m:ss.mmm (or m:ss.t with decimals=1). Negative/invalid → placeholder. */
export function fmtLap(t: number | null | undefined, decimals = 3): string {
  if (t == null || !isFinite(t) || t < 0) return decimals === 3 ? '-:--.---' : '-:--.-';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  const p = Math.pow(10, decimals);
  // floor (not round) so a timer never shows a value it hasn't reached yet
  const sf = Math.floor(s * p) / p;
  const [whole, frac] = sf.toFixed(decimals).split('.');
  return `${m}:${whole.padStart(2, '0')}.${frac}`;
}

export function fmtDelta(d: number | null | undefined, decimals = 2): string {
  if (d == null || !isFinite(d)) return '-.' + '-'.repeat(decimals);
  const sign = d < 0 ? '−' : '+';
  return sign + Math.abs(d).toFixed(decimals);
}

export function fmtSector(t: number | null | undefined): string {
  if (t == null || !isFinite(t)) return '--.---';
  return t.toFixed(3);
}

export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
