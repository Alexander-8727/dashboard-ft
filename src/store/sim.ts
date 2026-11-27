import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  createCore,
  selectNeutral,
  setSpeed as setSpeedCore,
  shiftGear,
  stepSim,
  type SimConfig,
  type SimCore,
  type Vehicle,
} from '../sim/engine';
import { evaluateWarnings, type Forced, type WarningId, WARNING_DEFS } from '../sim/warnings';
import { DEFAULT_SAFETY, GENERIC_STATES, type SafetyIndicator } from '../config/safety';
import type { Level } from '../types';
import { getSimConfig } from './settings';

export type OverrideKey = 'coolant' | 'oilTemp' | 'oilPress' | 'egt' | 'iat' | 'boost' | 'h2Mass';
export const OVERRIDES: { key: OverrideKey; label: string; min: number; max: number; step: number; unit: string }[] = [
  { key: 'coolant', label: 'Coolant temp', min: 20, max: 130, step: 1, unit: '°C' },
  { key: 'oilTemp', label: 'Oil temp', min: 20, max: 150, step: 1, unit: '°C' },
  { key: 'oilPress', label: 'Oil pressure', min: 0, max: 7, step: 0.1, unit: 'bar' },
  { key: 'egt', label: 'EGT', min: 100, max: 1050, step: 5, unit: '°C' },
  { key: 'iat', label: 'Intake air temp', min: 0, max: 90, step: 1, unit: '°C' },
  { key: 'boost', label: 'Boost', min: -0.6, max: 2.0, step: 0.05, unit: 'bar' },
  { key: 'h2Mass', label: 'H₂ remaining', min: 0, max: 2, step: 0.01, unit: 'kg' },
];

export type HistKey = 'rpm' | 'speed' | 'boost' | 'throttle' | 'brake' | 'coolant' | 'oilTemp' | 'oilPress' | 'egt' | 'iat' | 'latG';
const HIST_KEYS: HistKey[] = ['rpm', 'speed', 'boost', 'throttle', 'brake', 'coolant', 'oilTemp', 'oilPress', 'egt', 'iat', 'latG'];
export const HIST_LEN = 300;
const HIST_DT = 0.1;

export type PeakKey = 'rpm' | 'speed' | 'boost' | 'turboRpm' | 'coolant' | 'oilTemp' | 'oilPress' | 'egt' | 'iat' | 'h2Rate' | 'load';
const PEAK_KEYS: PeakKey[] = ['rpm', 'speed', 'boost', 'turboRpm', 'coolant', 'oilTemp', 'oilPress', 'egt', 'iat', 'h2Rate', 'load'];
type Peaks = Record<PeakKey, { min: number; max: number } | null>;

const emptyHistory = () => Object.fromEntries(HIST_KEYS.map((k) => [k, [] as number[]])) as Record<HistKey, number[]>;
const emptyPeaks = () => Object.fromEntries(PEAK_KEYS.map((k) => [k, null])) as Peaks;
const noFaults = () => Object.fromEntries(WARNING_DEFS.map((w) => [w.id, 'none'])) as Record<WarningId, Forced>;

export interface Toast {
  id: number;
  text: string;
}

interface SimState {
  running: boolean;
  mode: 'auto' | 'manual';
  manual: { throttle: number; brake: number };
  pit: boolean;
  core: SimCore;
  overrides: Partial<Record<OverrideKey, number>>;
  faults: Record<WarningId, Forced>;
  acked: Partial<Record<WarningId, Level>>;
  frozen: Vehicle | null;
  safety: SafetyIndicator[];
  history: Record<HistKey, number[]>;
  histAcc: number;
  peaks: Peaks;
  toast: Toast | null;

  start: () => void;
  stop: () => void;
  toggle: () => void;
  reset: () => void;
  tick: (dt: number, cfg: SimConfig) => void;
  shift: (dir: 1 | -1) => void;
  neutral: () => void;
  setMode: (m: 'auto' | 'manual') => void;
  setManual: (m: Partial<{ throttle: number; brake: number }>) => void;
  setSpeed: (kmh: number) => void;
  togglePit: () => void;
  setOverride: (k: OverrideKey, v: number | undefined) => void;
  clearOverrides: () => void;
  setFault: (id: WarningId, f: Forced) => void;
  clearFaults: () => void;
  ackAll: () => void;
  resetPeaks: () => void;
  setSafetyIndex: (id: string, index: number) => void;
  setSafetyEnabled: (id: string, on: boolean) => void;
  addSafety: (label: string) => void;
  removeSafety: (id: string) => void;
  resetSafety: () => void;
  notify: (text: string) => void;
}

function applyOverrides(v: Vehicle, o: Partial<Record<OverrideKey, number>>): Vehicle {
  let out = v;
  for (const k of Object.keys(o) as OverrideKey[]) {
    const val = o[k];
    if (val != null) {
      if (out === v) out = { ...v };
      out[k] = val;
    }
  }
  return out;
}

function pushHistory(h: Record<HistKey, number[]>, v: Vehicle) {
  const out = {} as Record<HistKey, number[]>;
  for (const k of HIST_KEYS) {
    const arr = h[k].length >= HIST_LEN ? h[k].slice(1) : h[k].slice();
    arr.push(v[k]);
    out[k] = arr;
  }
  return out;
}

function updatePeaks(p: Peaks, v: Vehicle): Peaks {
  if (v.rpm < 500) return p;
  const out = { ...p };
  for (const k of PEAK_KEYS) {
    const x = v[k];
    const cur = out[k];
    if (!cur) out[k] = { min: x, max: x };
    else if (x < cur.min || x > cur.max) out[k] = { min: Math.min(cur.min, x), max: Math.max(cur.max, x) };
  }
  return out;
}

let toastId = 0;

export const useSim = create<SimState>()(
  persist(
    (set, get) => ({
      running: false,
      mode: 'auto',
      manual: { throttle: 0, brake: 0 },
      pit: false,
      core: createCore(),
      overrides: {},
      faults: noFaults(),
      acked: {},
      frozen: null,
      safety: DEFAULT_SAFETY,
      history: emptyHistory(),
      histAcc: 0,
      peaks: emptyPeaks(),
      toast: null,

      start: () => set({ running: true }),
      stop: () => set({ running: false }),
      toggle: () => set((s) => ({ running: !s.running })),
      reset: () =>
        set((s) => ({
          running: false,
          core: { ...createCore(), v: applyOverrides(createCore().v, s.overrides) },
          manual: { throttle: 0, brake: 0 },
          pit: false,
          history: emptyHistory(),
          histAcc: 0,
          peaks: emptyPeaks(),
          frozen: s.frozen ? createCore().v : null,
        })),

      tick: (dt, cfg) =>
        set((s) => {
          if (!s.running) return {};
          const input = { mode: s.mode, throttle: s.manual.throttle, brake: s.manual.brake, pit: s.pit };
          const core = stepSim(s.core, input, cfg, dt);
          core.v = applyOverrides(core.v, s.overrides);
          let { history, histAcc, acked } = s;
          histAcc += dt;
          if (histAcc >= HIST_DT) {
            histAcc %= HIST_DT;
            history = pushHistory(history, core.v);
          }
          // re-arm acknowledged warnings once they clear
          if (Object.keys(acked).length) {
            const active = new Set(evaluateWarnings(core.v, s.faults, cfg.maxRpm).map((w) => w.def.id));
            const next: typeof acked = {};
            let changed = false;
            for (const k of Object.keys(acked) as WarningId[]) {
              if (active.has(k)) next[k] = acked[k];
              else changed = true;
            }
            if (changed) acked = next;
          }
          return { core, history, histAcc, acked, peaks: updatePeaks(s.peaks, core.v) };
        }),

      shift: (dir) => {
        const r = shiftGear(get().core, dir, getSimConfig().maxRpm);
        if (r.ok) set({ core: r.core });
        else if (r.reason === 'OVER-REV BLOCKED') get().notify('Downshift blocked · over-rev protection');
      },
      neutral: () => set((s) => ({ core: selectNeutral(s.core) })),
      setMode: (mode) => set({ mode, manual: { throttle: 0, brake: 0 } }),
      setManual: (m) => set((s) => ({ manual: { ...s.manual, ...m } })),
      setSpeed: (kmh) => set((s) => ({ core: setSpeedCore(s.core, kmh, getSimConfig().maxRpm) })),
      togglePit: () => set((s) => ({ pit: !s.pit })),
      setOverride: (k, val) =>
        set((s) => {
          const overrides = { ...s.overrides };
          if (val == null) delete overrides[k];
          else overrides[k] = val;
          return { overrides, core: { ...s.core, v: applyOverrides(s.core.v, overrides) } };
        }),
      clearOverrides: () => set({ overrides: {} }),
      setFault: (id, f) =>
        set((s) => {
          const faults = { ...s.faults, [id]: f };
          const acked = { ...s.acked };
          delete acked[id];
          let frozen = s.frozen;
          if (id === 'can') frozen = f === 'none' ? null : (s.frozen ?? s.core.v);
          return { faults, acked, frozen };
        }),
      clearFaults: () => set({ faults: noFaults(), acked: {}, frozen: null }),
      ackAll: () =>
        set((s) => {
          const ws = evaluateWarnings(s.core.v, s.faults, getSimConfig().maxRpm);
          const acked = { ...s.acked };
          for (const w of ws) acked[w.def.id] = w.level;
          return { acked };
        }),
      resetPeaks: () => set({ peaks: emptyPeaks() }),
      setSafetyIndex: (id, index) =>
        set((s) => ({ safety: s.safety.map((x) => (x.id === id ? { ...x, index: index % x.states.length } : x)) })),
      setSafetyEnabled: (id, enabled) =>
        set((s) => ({ safety: s.safety.map((x) => (x.id === id ? { ...x, enabled } : x)) })),
      addSafety: (label) =>
        set((s) => ({
          safety: [
            ...s.safety,
            {
              id: 'c' + Date.now().toString(36),
              label: label.trim().toUpperCase().slice(0, 8),
              description: 'Custom indicator (simulated)',
              states: GENERIC_STATES,
              index: 0,
              enabled: true,
              custom: true,
            },
          ],
        })),
      removeSafety: (id) => set((s) => ({ safety: s.safety.filter((x) => x.id !== id) })),
      resetSafety: () => set({ safety: DEFAULT_SAFETY }),
      notify: (text) => {
        const id = ++toastId;
        set({ toast: { id, text } });
        setTimeout(() => {
          if (get().toast?.id === id) set({ toast: null });
        }, 2200);
      },
    }),
    {
      name: 'h2t-dash-sim',
      version: 1,
      partialize: (s) => ({ safety: s.safety, mode: s.mode }),
    },
  ),
);
