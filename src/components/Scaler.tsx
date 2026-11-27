import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/** Renders children at a fixed design size, uniformly scaled to fit the parent. */
export function Scaler({ w, h, children, max = 3 }: { w: number; h: number; children: ReactNode; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [s, setS] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setS(Math.max(0.1, Math.min(max, r.width / w, r.height / h)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [w, h, max]);
  return (
    <div ref={ref} className="scaler">
      <div style={{ width: w * s, height: h * s, flex: 'none', visibility: s ? 'visible' : 'hidden' }}>
        <div style={{ width: w, height: h, transform: `scale(${s})`, transformOrigin: '0 0' }}>{children}</div>
      </div>
    </div>
  );
}
