import { useMemo } from 'react';
import { HIST_LEN } from '../../data/telemetry';
import { TRACK } from '../../config/track';

interface Series {
  data: number[];
  color: string;
  label?: string;
}

/** Minimal rolling line chart (fixed window of HIST_LEN samples). */
export function LineChart({
  series,
  min,
  max,
  w = 400,
  h = 80,
  title,
  value,
  guides = [],
}: {
  series: Series[];
  min: number;
  max: number;
  w?: number;
  h?: number;
  title: string;
  value?: string;
  guides?: { y: number; cls: string }[];
}) {
  const toY = (v: number) => h - ((Math.min(max, Math.max(min, v)) - min) / (max - min)) * (h - 4) - 2;
  const pts = (d: number[]) => {
    const off = HIST_LEN - d.length;
    return d.map((v, i) => `${(((off + i) / (HIST_LEN - 1)) * w).toFixed(1)},${toY(v).toFixed(1)}`).join(' ');
  };
  return (
    <div className="chart">
      <div className="chart-head">
        <span className="blk-label">{title}</span>
        {value && <span className="chart-val">{value}</span>}
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="chart-svg" style={{ height: h }}>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={0} x2={w} y1={h * f} y2={h * f} className="chart-grid" />
        ))}
        {guides.map((g) => (
          <line key={g.y + g.cls} x1={0} x2={w} y1={toY(g.y)} y2={toY(g.y)} className={'chart-guide ' + g.cls} />
        ))}
        {series.map((s, i) =>
          s.data.length > 1 ? (
            <polyline key={i} points={pts(s.data)} fill="none" stroke={s.color} strokeWidth={2} vectorEffect="non-scaling-stroke" />
          ) : null,
        )}
      </svg>
    </div>
  );
}

export function TrackMap({ dist, size = 260 }: { dist: number; size?: number }) {
  const { path, sx, sy, start, s1, s2 } = useMemo(() => {
    const b = TRACK.bounds;
    const pad = 14;
    const span = Math.max(b.maxX - b.minX, b.maxY - b.minY);
    const k = (size - pad * 2) / span;
    const ox = pad + (size - pad * 2 - (b.maxX - b.minX) * k) / 2;
    const oy = pad + (size - pad * 2 - (b.maxY - b.minY) * k) / 2;
    const sx = (x: number) => ox + (x - b.minX) * k;
    const sy = (y: number) => oy + (y - b.minY) * k;
    let d = '';
    for (let i = 0; i < TRACK.length; i += 4) d += (i ? 'L' : 'M') + sx(TRACK.x[i]).toFixed(1) + ' ' + sy(TRACK.y[i]).toFixed(1);
    const at = (i: number) => [sx(TRACK.x[i]), sy(TRACK.y[i])];
    return { path: d + 'Z', sx, sy, start: at(0), s1: at(TRACK.sectors[0]), s2: at(TRACK.sectors[1]) };
  }, [size]);
  const i = Math.floor(dist) % TRACK.length;
  const cx = sx(TRACK.x[i]);
  const cy = sy(TRACK.y[i]);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="trackmap">
      <path d={path} className="tm-track-bg" />
      <path d={path} className="tm-track" />
      <circle cx={s1[0]} cy={s1[1]} r={4} className="tm-sector" />
      <circle cx={s2[0]} cy={s2[1]} r={4} className="tm-sector" />
      <text x={s1[0] + 7} y={s1[1] + 4} className="tm-label">S2</text>
      <text x={s2[0] + 7} y={s2[1] + 4} className="tm-label">S3</text>
      <rect x={start[0] - 2} y={start[1] - 8} width={4} height={16} className="tm-start" />
      <circle cx={cx} cy={cy} r={7} className="tm-car" />
    </svg>
  );
}
