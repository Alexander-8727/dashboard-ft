import { useRef, useState, type PointerEvent } from 'react';
import { useSettings } from '../store/settings';
import { Screen, useScreenSize } from '../dash/Screen';
import { Scaler } from '../components/Scaler';
import { usePhoto, defaultCorners } from './photo';
import { rectToQuad, toMatrix3d, type Pt } from './homography';
import type { Corners } from '../config/display';
import type { ScreenPage } from '../types';

/**
 * The dashboard placed into the display opening of the team's wheel photo via
 * a perspective (corner-to-corner) transform. Approximate — not CAD-accurate.
 */
export function PhotoPreview({ page, calibrating }: { page: ScreenPage; calibrating: boolean }) {
  const photo = usePhoto();
  const { w, h } = useScreenSize();
  const stored = useSettings((s) => s.display.corners);
  const guides = useSettings((s) => s.display.guides);
  const setCorners = useSettings((s) => s.setCorners);
  const boxRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<number | null>(null);

  if (!photo.src) return null;
  const corners: Corners = stored ?? defaultCorners(photo.w, photo.h, w, h);
  const quad = corners.map(([x, y]) => [x * photo.w, y * photo.h]) as [Pt, Pt, Pt, Pt];
  const transform = toMatrix3d(rectToQuad(w, h, quad));

  const toNorm = (e: PointerEvent): [number, number] => {
    const r = boxRef.current!.getBoundingClientRect();
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
  };
  const onMove = (e: PointerEvent) => {
    if (drag == null) return;
    const next = corners.map((c) => [...c]) as Corners;
    next[drag] = toNorm(e);
    setCorners(next);
  };

  return (
    <Scaler w={photo.w} h={photo.h}>
      <div
        ref={boxRef}
        className={'photo-box' + (calibrating ? ' calibrating' : '')}
        style={{ width: photo.w, height: photo.h }}
        onPointerMove={onMove}
        onPointerUp={() => {
          if (drag != null) usePhoto.setState({ status: null });
          setDrag(null);
        }}
        onPointerLeave={() => setDrag(null)}
      >
        <img src={photo.src} width={photo.w} height={photo.h} alt="Team steering wheel reference" draggable={false} />
        <div className="photo-screen" style={{ width: w, height: h, transform }}>
          <Screen page={page} guides={guides} />
        </div>
        {calibrating && (
          <svg className="photo-cal" viewBox={`0 0 ${photo.w} ${photo.h}`} width={photo.w} height={photo.h}>
            <polygon points={quad.map((p) => p.join(',')).join(' ')} className="cal-quad" />
            {quad.map(([x, y], i) => (
              <g key={i}>
                <circle
                  cx={x}
                  cy={y}
                  r={Math.max(photo.w, photo.h) / 70}
                  className={'cal-handle' + (drag === i ? ' on' : '')}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    setDrag(i);
                  }}
                />
                <text x={x} y={y - Math.max(photo.w, photo.h) / 45} textAnchor="middle" className="cal-label" style={{ fontSize: Math.max(photo.w, photo.h) / 60 }}>
                  {['TL', 'TR', 'BR', 'BL'][i]}
                </text>
              </g>
            ))}
          </svg>
        )}
      </div>
    </Scaler>
  );
}
