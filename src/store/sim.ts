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
import { DEFAULT_SAFETY, GENERIC_STATES, type SafetyIndicator } from '../config/safety';
import { getSimConfig } from './settings';

/**
 * Simulation controller state (the "fake vehicle"). Only the simulation
 * source adapter and the control UI read this store — the dashboard reads
 * frames from data/telemetry.
 */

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

/** Injectable demo faults. */
export type FaultId = 'coolant' | 'oilPress' | 'egt' | 'ecu' | 'sensor' | 'can' | 'generic';
export type Forced = 'none' | 'warning' | 'critical';
export const FAULT_IDS: FaultId[] = ['coolant', 'oilPress', 'egt', 'ecu', 'sensor', 'can', 'generic'];
const noFaults = () => Object.fromEntries(FAULT_IDS.map((id) => [id, 'none'])) as Record<FaultId, Forced>;

interface SimState {
  running: boolean;
  time: number;
  mode: 'auto' | 'manual';
  manual: { throttle: number; brake: number };
  pit: boolean;
  core: SimCore;
  overrides: Partial<Record<OverrideKey, number>>;
  faults: Record<FaultId, Forced>;
  /** Engine data snapshot held while a CAN timeout is injected. */
  frozen: Vehicle | null;
  safety: SafetyIndicator[];

  start: () => void;
  stop: () => void;
  toggle: () => void;
  reset: () => void;
  tick: (dt: number, cfg: SimConfig) => void;
  /** Returns a reason string when the shift was refused. */
  shift: (dir: 1 | -1) => string | undefined;
  neutral: () => void;
  setMode: (m: 'auto' | 'manual') => void;
  setManual: (m: Partial<{ throttle: number; brake: number }>) => void;
  setSpeed: (kmh: number) => void;
  togglePit: () => void;
  setOverride: (k: OverrideKey, v: number | undefined) => void;
  clearOverrides: () => void;
  setFault: (id: FaultId, f: Forced) => void;
  clearFaults: () => void;
  setSafetyIndex: (id: string, index: number) => void;
  setSafetyEnabled: (id: string, on: boolean) => void;
  addSafety: (label: string) => void;
  removeSafety: (id: string) => void;
  resetSafety: () => void;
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

export const useSim = create<SimState>()(
  persist(
    (set, get) => ({
      running: false,
      time: 0,
      mode: 'auto',
      manual: { throttle: 0, brake: 0 },
      pit: false,
      core: createCore(),
      overrides: {},
      faults: noFaults(),
      frozen: null,
      safety: DEFAULT_SAFETY,

      start: () => set({ running: true }),
      stop: () => set({ running: false }),
      toggle: () => set((s) => ({ running: !s.running })),
      reset: () =>
        set((s) => {
          const core = createCore();
          return {
            running: false,
            time: 0,
            core: { ...core, v: applyOverrides(core.v, s.overrides) },
            manual: { throttle: 0, brake: 0 },
            pit: false,
            frozen: s.frozen ? core.v : null,
          };
        }),

      tick: (dt, cfg) =>
        set((s) => {
          if (!s.running) return {};
          const input = { mode: s.mode, throttle: s.manual.throttle, brake: s.manual.brake, pit: s.pit };
          const core = stepSim(s.core, input, cfg, dt);
          core.v = applyOverrides(core.v, s.overrides);
          return { core, time: s.time + dt };
        }),

      shift: (dir) => {
        const r = shiftGear(get().core, dir, getSimConfig().maxRpm);
        if (r.ok) set({ core: r.core });
        return r.ok ? undefined : r.reason;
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
          let frozen = s.frozen;
          if (id === 'can') frozen = f === 'none' ? null : (s.frozen ?? s.core.v);
          return { faults, frozen };
        }),
      clearFaults: () => set({ faults: noFaults(), frozen: null }),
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
    }),
    {
      name: 'h2t-dash-sim',
      version: 1,
      partialize: (s) => ({ safety: s.safety, mode: s.mode }),
    },
  ),
);
