import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { THEMES } from '../config/themes';
import { LAYOUTS, SCREEN_PAGES } from '../config/params';
import type {
  LayoutId,
  PageId,
  ParamKey,
  RpmConfig,
  ShiftConfig,
  SizeConfig,
  ThemeColors,
  Units,
  ViewMode,
} from '../types';
import { DEFAULT_DISPLAY, type Corners, type DisplayConfig } from '../config/display';
import type { SimConfig } from '../sim/engine';
import { PARAMS } from '../config/params';
import { clamp } from '../utils/format';

export interface SettingsData {
  themeId: string; // preset id or 'custom'
  colors: ThemeColors;
  layout: LayoutId;
  page: PageId;
  view: ViewMode;
  units: Units;
  visible: Record<ParamKey, boolean>;
  turboRpmSensor: boolean;
  rpm: RpmConfig;
  shift: ShiftConfig;
  sizes: SizeConfig;
  brightness: number;
  pitLimitKmh: number;
  rpmStyle: 'bar' | 'arc';
  display: DisplayConfig;
}

interface SettingsActions {
  setPage: (p: PageId) => void;
  cyclePage: (dir: 1 | -1) => void;
  setLayout: (l: LayoutId) => void;
  cycleLayout: (dir: 1 | -1) => void;
  setView: (v: ViewMode) => void;
  applyTheme: (id: string) => void;
  cycleTheme: (dir: 1 | -1) => void;
  setColor: (k: keyof ThemeColors, value: string) => void;
  setUnits: (u: Partial<Units>) => void;
  setVisible: (k: ParamKey, on: boolean) => void;
  setAllVisible: (on: boolean) => void;
  setTurboRpmSensor: (on: boolean) => void;
  setRpm: (r: Partial<RpmConfig>) => void;
  setShift: (s: Partial<ShiftConfig>) => void;
  setSize: (k: keyof SizeConfig, v: number) => void;
  setBrightness: (b: number) => void;
  setRpmStyle: (s: 'bar' | 'arc') => void;
  setDisplay: (d: Partial<Omit<DisplayConfig, 'screws'>>) => void;
  setScrews: (s: Partial<DisplayConfig['screws']>) => void;
  setCorners: (c: Corners | null) => void;
  setPitLimit: (kmh: number) => void;
  resetSettings: () => void;
}

const allVisible = Object.fromEntries(PARAMS.map((p) => [p.key, true])) as Record<ParamKey, boolean>;

export const DEFAULT_SETTINGS: SettingsData = {
  themeId: THEMES[0].id,
  colors: { ...THEMES[0].colors },
  layout: 'race',
  page: 'driver',
  view: 'wheel',
  units: { speed: 'kmh', boost: 'bar', temp: 'c', oilPress: 'bar' },
  visible: allVisible,
  turboRpmSensor: false,
  rpm: { displayMin: 0, max: 12000, redline: 11500 },
  shift: { mode: 'progressive', count: 15, startRpm: 8500, shiftRpm: 11200, flash: true, flashHz: 8 },
  sizes: { gear: 1, speed: 1, rpm: 1, lap: 1 },
  brightness: 1,
  pitLimitKmh: 40,
  rpmStyle: 'bar',
  display: DEFAULT_DISPLAY,
};

/** Keep RPM / shift settings mutually consistent. */
function normalise(rpm: RpmConfig, shift: ShiftConfig): { rpm: RpmConfig; shift: ShiftConfig } {
  const max = clamp(Math.round(rpm.max), 6000, 16000);
  const displayMin = clamp(rpm.displayMin, 0, max - 3000);
  const redline = clamp(rpm.redline, displayMin + 1000, max);
  const shiftRpm = clamp(shift.shiftRpm, displayMin + 1200, max);
  const startRpm = clamp(shift.startRpm, displayMin, shiftRpm - 500);
  return {
    rpm: { max, displayMin, redline },
    shift: { ...shift, shiftRpm, startRpm, count: clamp(Math.round(shift.count), 6, 20) },
  };
}

const PAGE_ORDER = SCREEN_PAGES.map((p) => p.id);
const wrap = (i: number, n: number) => ((i % n) + n) % n;

export const useSettings = create<SettingsData & SettingsActions>()(
  persist(
    (set, get) => ({
      ...DEFAULT_SETTINGS,
      setPage: (page) => set({ page }),
      cyclePage: (dir) => {
        const cur = get().page;
        const i = PAGE_ORDER.indexOf(cur as (typeof PAGE_ORDER)[number]);
        set({ page: PAGE_ORDER[wrap((i < 0 ? 0 : i) + dir, PAGE_ORDER.length)] });
      },
      setLayout: (layout) => set({ layout }),
      cycleLayout: (dir) => {
        const ids = LAYOUTS.map((l) => l.id);
        set({ layout: ids[wrap(ids.indexOf(get().layout) + dir, ids.length)] });
      },
      setView: (view) => set({ view }),
      applyTheme: (id) => {
        const t = THEMES.find((x) => x.id === id);
        if (t) set({ themeId: id, colors: { ...t.colors } });
      },
      cycleTheme: (dir) => {
        const i = THEMES.findIndex((t) => t.id === get().themeId);
        const t = THEMES[wrap((i < 0 ? 0 : i) + dir, THEMES.length)];
        set({ themeId: t.id, colors: { ...t.colors } });
      },
      setColor: (k, value) => set((s) => ({ themeId: 'custom', colors: { ...s.colors, [k]: value } })),
      setUnits: (u) => set((s) => ({ units: { ...s.units, ...u } })),
      setVisible: (k, on) => set((s) => ({ visible: { ...s.visible, [k]: on } })),
      setAllVisible: (on) =>
        set({ visible: Object.fromEntries(PARAMS.map((p) => [p.key, on])) as Record<ParamKey, boolean> }),
      setTurboRpmSensor: (turboRpmSensor) => set({ turboRpmSensor }),
      setRpm: (r) => set((s) => normalise({ ...s.rpm, ...r }, s.shift)),
      setShift: (sh) => set((s) => normalise(s.rpm, { ...s.shift, ...sh })),
      setSize: (k, v) => set((s) => ({ sizes: { ...s.sizes, [k]: clamp(v, 0.7, 1.3) } })),
      setBrightness: (b) => set({ brightness: clamp(b, 0.3, 1) }),
      setRpmStyle: (rpmStyle) => set({ rpmStyle }),
      setDisplay: (d) =>
        set((s) => {
          const n = { ...s.display, ...d };
          n.widthMm = clamp(n.widthMm, 60, 300);
          n.heightMm = clamp(n.heightMm, 30, 160);
          n.marginXmm = clamp(n.marginXmm, 0, 15);
          n.marginYmm = clamp(n.marginYmm, 0, 15);
          return { display: n };
        }),
      setScrews: (sc) => set((s) => ({ display: { ...s.display, screws: { ...s.display.screws, ...sc } } })),
      setCorners: (corners) => set((s) => ({ display: { ...s.display, corners } })),
      setPitLimit: (kmh) => set({ pitLimitKmh: clamp(kmh, 20, 80) }),
      // keeps photo calibration: it describes the physical photo, not a preference
      resetSettings: () => set({ ...DEFAULT_SETTINGS, page: get().page, display: { ...DEFAULT_DISPLAY, corners: get().display.corners } }),
    }),
    {
      name: 'h2t-dash-settings',
      version: 2,
      migrate: (p) => p as SettingsData,
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<SettingsData>;
        return {
          ...current,
          ...p,
          colors: { ...current.colors, ...p.colors },
          units: { ...current.units, ...p.units },
          visible: { ...current.visible, ...p.visible },
          rpm: { ...current.rpm, ...p.rpm },
          shift: { ...current.shift, ...p.shift },
          sizes: { ...current.sizes, ...p.sizes },
          display: { ...current.display, ...p.display, screws: { ...current.display.screws, ...p.display?.screws } },
        };
      },
    },
  ),
);

export function getSimConfig(): SimConfig {
  const s = useSettings.getState();
  return { maxRpm: s.rpm.max, shiftRpm: s.shift.shiftRpm, pitLimitKmh: s.pitLimitKmh };
}
