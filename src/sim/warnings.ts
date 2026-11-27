import type { Level } from '../types';
import type { Vehicle } from './engine';

export type WarningId = 'coolant' | 'oilPress' | 'egt' | 'ecu' | 'sensor' | 'can' | 'generic';
export type Forced = 'none' | 'warning' | 'critical';

export interface WarningDef {
  id: WarningId;
  label: string;
  short: string;
  detail: string;
  source: 'value' | 'fault';
}

export const WARNING_DEFS: WarningDef[] = [
  { id: 'coolant', label: 'HIGH COOLANT TEMP', short: 'CLT', detail: 'Warn ≥ 105 °C · Crit ≥ 112 °C', source: 'value' },
  { id: 'oilPress', label: 'LOW OIL PRESSURE', short: 'OILP', detail: 'RPM-dependent minimum', source: 'value' },
  { id: 'egt', label: 'HIGH EGT', short: 'EGT', detail: 'Warn ≥ 880 °C · Crit ≥ 940 °C', source: 'value' },
  { id: 'ecu', label: 'ECU COMM ERROR', short: 'ECU', detail: 'Engine channels invalid', source: 'fault' },
  { id: 'sensor', label: 'SENSOR FAILURE · IAT', short: 'SENS', detail: 'IAT sensor open circuit', source: 'fault' },
  { id: 'can', label: 'CAN TIMEOUT', short: 'CAN', detail: 'Engine data frozen / stale', source: 'fault' },
  { id: 'generic', label: 'VEHICLE WARNING', short: 'VEH', detail: 'Generic demonstration warning', source: 'fault' },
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

export const forcedLevel = (f: Forced): Level => (f === 'none' ? 'normal' : f);

export function oilPressLevel(v: Vehicle, maxRpm: number): Level {
  if (v.rpm < 800) return 'normal'; // engine not running
  const min = oilPressMin(v.rpm, maxRpm);
  if (v.oilPress < min * 0.6) return 'critical';
  if (v.oilPress < min) return 'warning';
  return 'normal';
}

export function autoLevel(id: WarningId, v: Vehicle, maxRpm: number): Level {
  switch (id) {
    case 'coolant':
      return above(v.coolant, THRESHOLDS.coolant);
    case 'egt':
      return above(v.egt, THRESHOLDS.egt);
    case 'oilPress':
      return oilPressLevel(v, maxRpm);
    default:
      return 'normal';
  }
}

export interface ActiveWarning {
  def: WarningDef;
  level: Level;
}

export function evaluateWarnings(v: Vehicle, faults: Record<WarningId, Forced>, maxRpm: number): ActiveWarning[] {
  return WARNING_DEFS.map((def) => ({
    def,
    level: maxLevel(autoLevel(def.id, v, maxRpm), forcedLevel(faults[def.id])),
  }))
    .filter((w) => w.level !== 'normal')
    .sort((a, b) => LEVEL_RANK[b.level] - LEVEL_RANK[a.level]);
}

/** Colour state of an individual readout. */
export function channelLevel(
  key: string,
  v: Vehicle,
  maxRpm: number,
  faults: Record<WarningId, Forced>,
): Level {
  switch (key) {
    case 'coolant':
      return maxLevel(above(v.coolant, THRESHOLDS.coolant), forcedLevel(faults.coolant));
    case 'egt':
      return maxLevel(above(v.egt, THRESHOLDS.egt), forcedLevel(faults.egt));
    case 'oilPress':
      return maxLevel(oilPressLevel(v, maxRpm), forcedLevel(faults.oilPress));
    case 'oilTemp':
      return above(v.oilTemp, THRESHOLDS.oilTemp);
    case 'iat':
      return above(v.iat, THRESHOLDS.iat);
    default:
      return 'normal';
  }
}
