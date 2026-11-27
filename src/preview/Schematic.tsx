import { useSettings } from '../store/settings';
import { Screen, useScreenSize } from '../dash/Screen';
import { Scaler } from '../components/Scaler';
import { PX_PER_MM } from '../config/display';
import type { ScreenPage } from '../types';

/**
 * To-scale schematic of the display mounting area: opening, hidden margins
 * and screw positions, drawn from the configured millimetre values.
 * This is NOT the wheel's shape — load a photo for that.
 */
export function Schematic({ page }: { page: ScreenPage }) {
  const d = useSettings((s) => s.display);
  const { w, h } = useScreenSize();
  const k = PX_PER_MM;
  const frame = Math.max(14, d.screws.offsetMm + d.screws.diameterMm + 6) * k;
  const dim = 16 * k; // room for dimension lines
  const W = w + frame * 2 + dim;
  const H = h + frame * 2 + dim;
  const ox = frame + dim; // opening origin
  const oy = frame;
  const o = d.screws.offsetMm * k;
  const r = (d.screws.diameterMm * k) / 2;
  const screws: [number, number][] = [];
  if (d.screws.count >= 4) screws.push([-o, -o], [w + o, -o], [w + o, h + o], [-o, h + o]);
  if (d.screws.count === 6) screws.push([w / 2, -o], [w / 2, h + o]);

  return (
    <Scaler w={W} h={H}>
      <div className="schematic" style={{ width: W, height: H }}>
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
          <defs>
            <pattern id="cf" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="10" height="10" fill="#15171b" />
              <rect width="5" height="5" fill="#1d2025" />
              <rect x="5" y="5" width="5" height="5" fill="#1d2025" />
            </pattern>
          </defs>
          <rect x={dim} y={0} width={w + frame * 2} height={h + frame * 2} rx={frame * 0.6} fill="url(#cf)" stroke="#30343a" strokeWidth={2} />
          <rect x={ox - 3} y={oy - 3} width={w + 6} height={h + 6} rx={4} fill="#020203" stroke="#3a3f46" strokeWidth={2} />
          {screws.map(([x, y], i) => (
            <g key={i} transform={`translate(${ox + x} ${oy + y})`}>
              <circle r={r + 3} fill="#0d0e10" stroke="#4a4f57" strokeWidth={1.5} />
              <circle r={r} fill="#7b818a" />
              <path d={`M ${-r * 0.7} 0 H ${r * 0.7} M 0 ${-r * 0.7} V ${r * 0.7}`} stroke="#2a2d32" strokeWidth={1.5} />
            </g>
          ))}
          {/* dimensions */}
          <g className="dim">
            <line x1={ox} x2={ox + w} y1={H - dim / 2} y2={H - dim / 2} />
            <line x1={ox} x2={ox} y1={H - dim / 2 - 10} y2={H - dim / 2 + 10} />
            <line x1={ox + w} x2={ox + w} y1={H - dim / 2 - 10} y2={H - dim / 2 + 10} />
            <text x={ox + w / 2} y={H - dim / 2 - 8} textAnchor="middle">
              {d.widthMm} mm
            </text>
            <line x1={dim / 2} x2={dim / 2} y1={oy} y2={oy + h} />
            <line x1={dim / 2 - 10} x2={dim / 2 + 10} y1={oy} y2={oy} />
            <line x1={dim / 2 - 10} x2={dim / 2 + 10} y1={oy + h} y2={oy + h} />
            <text x={dim / 2 - 8} y={oy + h / 2} textAnchor="middle" transform={`rotate(-90 ${dim / 2 - 8} ${oy + h / 2})`}>
              {d.heightMm} mm
            </text>
          </g>
        </svg>
        <div className="schematic-screen" style={{ left: ox, top: oy }}>
          <Screen page={page} guides={d.guides} />
        </div>
      </div>
    </Scaler>
  );
}
