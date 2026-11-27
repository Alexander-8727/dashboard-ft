import type { ReactNode } from 'react';
import { useSettings } from '../store/settings';
import { useDisplay } from '../hooks/useDash';

const A0 = 210; // deg, start (lower-left)
const SWEEP = 240;

function pt(cx: number, cy: number, r: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy - r * Math.sin(a)];
}
function arc(cx: number, cy: number, r: number, p0: number, p1: number) {
  const a0 = A0 - SWEEP * p0;
  const a1 = A0 - SWEEP * p1;
  const [x0, y0] = pt(cx, cy, r, a0);
  const [x1, y1] = pt(cx, cy, r, a1);
  const large = SWEEP * (p1 - p0) > 180 ? 1 : 0;
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

function useRpmFrac() {
  const v = useDisplay();
  const rpm = useSettings((s) => s.rpm);
  const shift = useSettings((s) => s.shift);
  const span = rpm.max - rpm.displayMin;
  const frac = (x: number) => Math.min(1, Math.max(0, (x - rpm.displayMin) / span));
  const level = v.rpm >= rpm.redline ? 'crit' : v.rpm >= shift.shiftRpm ? 'shift' : v.rpm >= shift.startRpm ? 'high' : 'norm';
  return { v, rpm, shift, frac, level };
}

/** Large arc tachometer; children render in its centre (gear). */
export function RpmArc({ children, showNumber = true }: { children?: ReactNode; showNumber?: boolean }) {
  const { v, rpm, frac, level } = useRpmFrac();
  const cx = 200, cy = 178, r = 158;
  const p = frac(v.rpm);
  const ticks: ReactNode[] = [];
  const first = Math.ceil(rpm.displayMin / 1000) * 1000;
  const majorEvery = rpm.max - rpm.displayMin > 10000 ? 2000 : 1000;
  for (let x = first; x <= rpm.max; x += 1000) {
    const f = frac(x);
    const major = x % majorEvery === 0;
    const [x0, y0] = pt(cx, cy, r - 16, A0 - SWEEP * f);
    const [x1, y1] = pt(cx, cy, r - (major ? 30 : 24), A0 - SWEEP * f);
    const red = x >= rpm.redline;
    ticks.push(<line key={'t' + x} x1={x0} y1={y0} x2={x1} y2={y1} className={'arc-tick' + (red ? ' red' : '')} />);
    if (major) {
      const [lx, ly] = pt(cx, cy, r - 44, A0 - SWEEP * f);
      ticks.push(
        <text key={'l' + x} x={lx} y={ly + 5} className={'arc-label' + (red ? ' red' : '')} textAnchor="middle">
          {x / 1000}
        </text>,
      );
    }
  }
  return (
    <div className="rpm-arc">
      <svg viewBox="0 0 400 300" className="rpm-arc-svg">
        <path d={arc(cx, cy, r, 0, 1)} className="arc-track" pathLength={240} />
        <path d={arc(cx, cy, r + 13, frac(rpm.redline), 1)} className="arc-red" />
        {p > 0.002 && <path d={arc(cx, cy, r, 0, p)} className={`arc-fill lvl-${level}`} pathLength={240 * p} />}
        {ticks}
      </svg>
      <div className="rpm-arc-center">{children}</div>
      {showNumber && (
        <div className={`rpm-arc-num lvl-${level}`}>
          <span className="num">{Math.round(v.rpm / 10) * 10}</span>
          <span className="unit">RPM</span>
        </div>
      )}
    </div>
  );
}

/** Segmented horizontal tachometer. */
export function RpmBar({ segments = 48, showNumber = true }: { segments?: number; showNumber?: boolean }) {
  const { v, rpm, shift, frac, level } = useRpmFrac();
  const p = frac(v.rpm);
  const segs = [];
  for (let i = 0; i < segments; i++) {
    const at = rpm.displayMin + ((i + 0.5) / segments) * (rpm.max - rpm.displayMin);
    const on = (i + 0.5) / segments <= p;
    const zone = at >= rpm.redline ? 'red' : at >= shift.startRpm ? 'high' : 'norm';
    segs.push(<span key={i} className={`seg z-${zone}${on ? ' on' : ''}`} />);
  }
  return (
    <div className="rpm-bar">
      <div className="rpm-bar-segs">{segs}</div>
      {showNumber && (
        <div className={`rpm-bar-num lvl-${level}`}>
          <span className="num">{Math.round(v.rpm / 10) * 10}</span>
          <span className="unit">RPM</span>
        </div>
      )}
    </div>
  );
}
