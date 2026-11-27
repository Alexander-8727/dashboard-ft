import { describe, expect, it } from 'vitest';
import { applyH, rectToQuad, type Pt } from '../preview/homography';
import { screenPx, DEFAULT_DISPLAY } from '../config/display';
import { buildFrame } from '../sim/simSource';
import { useSim } from '../store/sim';

describe('homography', () => {
  it('maps rectangle corners exactly onto a perspective quad', () => {
    const q: [Pt, Pt, Pt, Pt] = [[100, 80], [520, 60], [560, 300], [90, 330]];
    const m = rectToQuad(720, 340, q);
    const corners: Pt[] = [[0, 0], [720, 0], [720, 340], [0, 340]];
    corners.forEach(([x, y], i) => {
      const [X, Y] = applyH(m, x, y);
      expect(X).toBeCloseTo(q[i][0], 6);
      expect(Y).toBeCloseTo(q[i][1], 6);
    });
  });
  it('handles the affine (parallelogram) case', () => {
    const m = rectToQuad(100, 50, [[10, 10], [110, 10], [110, 60], [10, 60]]);
    expect(applyH(m, 50, 25)).toEqual([60, 35]);
  });
});

describe('display geometry', () => {
  it('180 × 85 mm opening at 4 px/mm', () => {
    expect(screenPx(DEFAULT_DISPLAY)).toEqual({ w: 720, h: 340, mx: 8, my: 8 });
  });
});

describe('simulation source adapter', () => {
  it('marks ECU channels invalid / stale under injected faults', () => {
    const s = useSim.getState();
    s.setFault('ecu', 'warning');
    let f = buildFrame(useSim.getState());
    expect(f.validity.coolant).toBe('invalid');
    expect(f.validity.speed).toBeUndefined();
    expect(f.link.ecu).toBe('warning');
    s.clearFaults();
    useSim.getState().setFault('can', 'critical');
    f = buildFrame(useSim.getState());
    expect(f.validity.egt).toBe('stale');
    expect(f.link.simulated).toBe(true);
    useSim.getState().clearFaults();
  });
});
