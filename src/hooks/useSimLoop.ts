import { useEffect } from 'react';
import { useSim } from '../store/sim';
import { getSimConfig } from '../store/settings';

/** Drives the central simulation from requestAnimationFrame. */
export function useSimLoop() {
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const { running, tick } = useSim.getState();
      if (running && dt > 0) {
        const cfg = getSimConfig();
        // sub-step for stability on slow frames
        const steps = dt > 0.02 ? 2 : 1;
        for (let i = 0; i < steps; i++) tick(dt / steps, cfg);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
}
