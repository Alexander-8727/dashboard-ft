import { create } from 'zustand';
import { emptyFrame, type DashFrame, type Signals } from './types';

/**
 * Dashboard-side telemetry store. Any data source calls `publish(frame)`;
 * the dashboard keeps a short history and session min/max from the frames it
 * receives, exactly as a real dash logger would.
 */

export type HistKey = 'rpm' | 'speed' | 'boost' | 'throttle' | 'brake' | 'coolant' | 'oilTemp' | 'oilPress' | 'egt' | 'iat' | 'latG';
const HIST_KEYS: HistKey[] = ['rpm', 'speed', 'boost', 'throttle', 'brake', 'coolant', 'oilTemp', 'oilPress', 'egt', 'iat', 'latG'];
export const HIST_LEN = 300;
const HIST_DT = 0.1;

export type PeakKey = 'rpm' | 'speed' | 'boost' | 'turboRpm' | 'coolant' | 'oilTemp' | 'oilPress' | 'egt' | 'iat' | 'h2Rate' | 'load';
const PEAK_KEYS: PeakKey[] = ['rpm', 'speed', 'boost', 'turboRpm', 'coolant', 'oilTemp', 'oilPress', 'egt', 'iat', 'h2Rate', 'load'];
export type Peaks = Record<PeakKey, { min: number; max: number } | null>;

const emptyHistory = () => Object.fromEntries(HIST_KEYS.map((k) => [k, [] as number[]])) as Record<HistKey, number[]>;
const emptyPeaks = () => Object.fromEntries(PEAK_KEYS.map((k) => [k, null])) as Peaks;

function pushHistory(h: Record<HistKey, number[]>, s: Signals) {
  const out = {} as Record<HistKey, number[]>;
  for (const k of HIST_KEYS) {
    const arr = h[k].length >= HIST_LEN ? h[k].slice(1) : h[k].slice();
    arr.push(s[k]);
    out[k] = arr;
  }
  return out;
}

function updatePeaks(p: Peaks, f: DashFrame): Peaks {
  if (f.signals.rpm < 500) return p;
  let out = p;
  for (const k of PEAK_KEYS) {
    if (f.validity[k] && f.validity[k] !== 'ok') continue;
    const x = f.signals[k];
    const cur = p[k];
    if (!cur || x < cur.min || x > cur.max) {
      if (out === p) out = { ...p };
      out[k] = cur ? { min: Math.min(cur.min, x), max: Math.max(cur.max, x) } : { min: x, max: x };
    }
  }
  return out;
}

interface TelemetryState {
  frame: DashFrame;
  history: Record<HistKey, number[]>;
  histT: number;
  peaks: Peaks;
  publish: (f: DashFrame) => void;
  resetPeaks: () => void;
}

export const useTelemetry = create<TelemetryState>()((set) => ({
  frame: emptyFrame(),
  history: emptyHistory(),
  histT: 0,
  peaks: emptyPeaks(),
  publish: (frame) =>
    set((s) => {
      let { history, histT, peaks } = s;
      if (frame.t < s.frame.t) {
        // source reset its session
        history = emptyHistory();
        peaks = emptyPeaks();
        histT = frame.t;
      }
      if (frame.t - histT >= HIST_DT) {
        history = pushHistory(history, frame.signals);
        histT = frame.t;
      }
      if (frame.link.running) peaks = updatePeaks(peaks, frame);
      return { frame, history, histT, peaks };
    }),
  resetPeaks: () => set({ peaks: emptyPeaks() }),
}));
