import type { ReactNode } from 'react';
import { useSettings } from '../../store/settings';
import { useFrame } from '../hooks';

function useRpm() {
  const rpmNow = useFrame((f) => f.signals.rpm);
  const rpm = useSettings((s) => s.rpm);
  const shift = useSettings((s) => s.shift);
  const span = rpm.max - rpm.displayMin;
  const frac = (x: number) => Math.min(1, Math.max(0, (x - rpm.displayMin) / span));
  const level = rpmNow >= rpm.redline ? 'crit' : rpmNow >= shift.shiftRpm ? 'shift' : 'norm';
  return { rpmNow, rpm, shift, frac, level };
}

const rpmText = (x: number) => String(Math.round(x / 10) * 10);

/** Segmented horizontal tachometer — primary RPM display on the wide screen. */
export function RpmBar({ segments = 40, showNumber = true }: { segments?: number; showNumber?: boolean }) {
  const { rpmNow, rpm, shift, frac, level } = useRpm();
  const p = frac(rpmNow);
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
        <div className={`rpm-num lvl-${level}`}>
          <span className="num">{rpmText(rpmNow)}</span>
        </div>
      )}
    </div>
  );
}

export function RpmNumber() {
  const { rpmNow, level } = useRpm();
  return (
    <div className={`rpm-num big lvl-${level}`}>
      <span className="num">{rpmText(rpmNow)}</span>
      <span className="unit">RPM</span>
    </div>
  );
}

const A0 = 210;
const SWEEP = 240;
function pt(cx: number, cy: number, r: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy - r * Math.sin(a)];
}
function arc(cx: number, cy: number, r: number, p0: number, p1: number) {
  const [x0, y0] = pt(cx, cy, r, A0 - SWEEP * p0);
  const [x1, y1] = pt(cx, cy, r, A0 - SWEEP * p1);
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${SWEEP * (p1 - p0) > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

/** Arc tachometer (optional style, best on taller screens). Children render in its centre. */
export function RpmArc({ children }: { children?: ReactNode }) {
  const { rpmNow, rpm, frac, level } = useRpm();
  const cx = 200, cy = 170, r = 150;
  const p = frac(rpmNow);
  const labels: ReactNode[] = [];
  const step = rpm.max - rpm.displayMin > 8000 ? 2000 : 1000;
  for (let x = Math.ceil(rpm.displayMin / step) * step; x <= rpm.max; x += step) {
    const [lx, ly] = pt(cx, cy, r - 38, A0 - SWEEP * frac(x));
    labels.push(
      <text key={x} x={lx} y={ly + 7} className={'arc-label' + (x >= rpm.redline ? ' red' : '')} textAnchor="middle">
        {x / 1000}
      </text>,
    );
  }
  return (
    <div className="rpm-arc">
      <svg viewBox="0 0 400 270" className="rpm-arc-svg">
        <path d={arc(cx, cy, r, 0, 1)} className="arc-track" pathLength={240} />
        <path d={arc(cx, cy, r + 14, frac(rpm.redline), 1)} className="arc-red" />
        {p > 0.002 && <path d={arc(cx, cy, r, 0, p)} className={`arc-fill lvl-${level}`} pathLength={240 * p} />}
        {labels}
      </svg>
      <div className="rpm-arc-center">{children}</div>
      <div className={`rpm-arc-num lvl-${level}`}>
        <span className="num">{rpmText(rpmNow)}</span>
      </div>
    </div>
  );
}
