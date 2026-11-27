import type { Level } from '../types';
import type { DashFrame, Signals } from '../data/types';

/** Dashboard warning logic — evaluated purely from received frames. */

export type WarningId = 'coolant' | 'oilPress' | 'egt' | 'ecu' | 'sensor' | 'can' | 'generic';

export interface WarningDef {
  id: WarningId;
  label: string;
  short: string;
  detail: string;
  source: 'value' | 'link';
}

export const WARNING_DEFS: WarningDef[] = [
  { id: 'coolant', label: 'COOLANT HOT', short: 'CLT', detail: 'Warn ≥ 105 °C · Crit ≥ 112 °C', source: 'value' },
  { id: 'oilPress', label: 'OIL PRESSURE LOW', short: 'OILP', detail: 'RPM-dependent minimum', source: 'value' },
  { id: 'egt', label: 'EGT HIGH', short: 'EGT', detail: 'Warn ≥ 880 °C · Crit ≥ 940 °C', source: 'value' },
  { id: 'ecu', label: 'ECU COMM ERROR', short: 'ECU', detail: 'Engine channels invalid', source: 'link' },
  { id: 'sensor', label: 'SENSOR FAIL · IAT', short: 'SENS', detail: 'IAT sensor open circuit', source: 'link' },
  { id: 'can', label: 'CAN TIMEOUT', short: 'CAN', detail: 'Engine data frozen / stale', source: 'link' },
  { id: 'generic', label: 'VEHICLE WARNING', short: 'VEH', detail: 'Generic demonstration warning', source: 'value' },
];

export const LEVEL_RANK: Record<Level, number> = { normal: 0, warning: 1, critical: 2 };

export const THRESHOLDS = {
  coolant: { warn: 105, crit: 112 },
  oilTemp: { warn: 125, crit: 135 },
  egt: { warn: 880, crit: 940 },
  iat: { warn: 60, crit: 75 },
};

/** Minimum acceptable oil pressure (bar) for a given RPM. */
export const oilPressMin = (rpm: number, maxRpm: number) => 0.6 + 2.0 * (rpm / maxRpm);

const above = (x: number, t: { warn: number; crit: number }): Level =>
  x >= t.crit ? 'critical' : x >= t.warn ? 'warning' : 'normal';

export const maxLevel = (a: Level, b: Level): Level => (LEVEL_RANK[a] >= LEVEL_RANK[b] ? a : b);
const lvl = (x: 'none' | 'ok' | 'warning' | 'critical'): Level => (x === 'none' || x === 'ok' ? 'normal' : x);

export function oilPressLevel(s: Signals, maxRpm: number): Level {
  if (s.rpm < 800) return 'normal'; // engine not running
  const min = oilPressMin(s.rpm, maxRpm);
  if (s.oilPress < min * 0.6) return 'critical';
  if (s.oilPress < min) return 'warning';
  return 'normal';
}

export interface ActiveWarning {
  def: WarningDef;
  level: Level;
}

export function warningLevel(id: WarningId, f: DashFrame, maxRpm: number): Level {
  const s = f.signals;
  const ok = (k: 'coolant' | 'egt' | 'oilPress') => (f.validity[k] ?? 'ok') !== 'invalid';
  switch (id) {
    case 'coolant':
      return maxLevel(ok('coolant') ? above(s.coolant, THRESHOLDS.coolant) : 'normal', lvl(f.alerts.coolant));
    case 'egt':
      return maxLevel(ok('egt') ? above(s.egt, THRESHOLDS.egt) : 'normal', lvl(f.alerts.egt));
    case 'oilPress':
      return maxLevel(ok('oilPress') ? oilPressLevel(s, maxRpm) : 'normal', lvl(f.alerts.oilPress));
    case 'generic':
      return lvl(f.alerts.generic);
    case 'ecu':
      return lvl(f.link.ecu);
    case 'can':
      return lvl(f.link.can);
    case 'sensor':
      return lvl(f.link.sensors);
  }
}

export function evaluateWarnings(f: DashFrame, maxRpm: number): ActiveWarning[] {
  return WARNING_DEFS.map((def) => ({ def, level: warningLevel(def.id, f, maxRpm) }))
    .filter((w) => w.level !== 'normal')
    .sort((a, b) => LEVEL_RANK[b.level] - LEVEL_RANK[a.level]);
}

/** Colour state of an individual readout. */
export function channelLevel(key: string, f: DashFrame, maxRpm: number): Level {
  const s = f.signals;
  switch (key) {
    case 'coolant':
    case 'egt':
    case 'oilPress':
      return warningLevel(key, f, maxRpm);
    case 'oilTemp':
      return above(s.oilTemp, THRESHOLDS.oilTemp);
    case 'iat':
      return above(s.iat, THRESHOLDS.iat);
    default:
      return 'normal';
  }
}
