import type { ShiftConfig, ThemeColors } from '../types';

export interface LedFrame {
  lit: boolean[];
  colors: string[];
  flashing: boolean;
}

const zoneColor = (pos: number, c: ThemeColors) => (pos < 1 / 3 ? c.ledLow : pos < 2 / 3 ? c.ledMid : c.ledHigh);

/**
 * progressive – fills left → right, colour by position.
 * converge    – fills from both ends toward the centre (F1-style).
 * stage       – fills left → right, but every lit LED takes the colour of
 *               the current RPM stage.
 * At / above shiftRpm all LEDs light in the flash colour (and blink if enabled).
 */
export function computeLeds(rpm: number, cfg: ShiftConfig, c: ThemeColors): LedFrame {
  const n = cfg.count;
  const span = Math.max(1, cfg.shiftRpm - cfg.startRpm);
  const p = Math.min(1, Math.max(0, (rpm - cfg.startRpm) / span));
  const atShift = rpm >= cfg.shiftRpm;

  if (atShift) {
    return { lit: Array(n).fill(true), colors: Array(n).fill(c.ledFlash), flashing: cfg.flash };
  }

  const lit: boolean[] = [];
  const colors: string[] = [];
  if (cfg.mode === 'converge') {
    const half = Math.ceil(n / 2);
    const on = rpm >= cfg.startRpm ? Math.max(1, Math.ceil(p * half)) : 0;
    for (let i = 0; i < n; i++) {
      const fromEdge = Math.min(i, n - 1 - i); // 0 at edges
      lit.push(fromEdge < on);
      colors.push(zoneColor(fromEdge / half, c));
    }
  } else {
    const on = rpm >= cfg.startRpm ? Math.max(1, Math.ceil(p * n)) : 0;
    const stage = zoneColor(Math.max(0, on - 1) / n, c);
    for (let i = 0; i < n; i++) {
      lit.push(i < on);
      colors.push(cfg.mode === 'stage' ? stage : zoneColor(i / n, c));
    }
  }
  return { lit, colors, flashing: false };
}
