import type { Units } from '../types';
import type { Vehicle } from '../sim/engine';
import {
  BOOST_DECIMALS,
  BOOST_LABEL,
  OIL_DECIMALS,
  OIL_LABEL,
  SPEED_LABEL,
  TEMP_LABEL,
  convertBoost,
  convertOilPress,
  convertSpeed,
  convertTemp,
} from '../utils/units';
import { THRESHOLDS } from '../sim/warnings';
import { H2_CAPACITY_KG, MAX_BOOST, MIN_BOOST } from '../sim/engine';

export type ChannelKey =
  | 'rpm'
  | 'speed'
  | 'boost'
  | 'turboRpm'
  | 'coolant'
  | 'oilTemp'
  | 'oilPress'
  | 'egt'
  | 'iat'
  | 'h2Rate'
  | 'h2Mass'
  | 'throttle'
  | 'brake'
  | 'load'
  | 'latG'
  | 'longG';

export interface ChannelDef {
  key: ChannelKey;
  label: string;
  short: string;
  /** Gauge range in internal units (°C, bar, km/h…). */
  min: number;
  max: number;
  warn?: number;
  crit?: number;
  /** Warning when value is BELOW threshold. */
  low?: boolean;
  /** Value comes from the ECU (invalid on ECU comm error, frozen on CAN timeout). */
  ecu: boolean;
}

export const CHANNELS: Record<ChannelKey, ChannelDef> = {
  rpm: { key: 'rpm', label: 'Engine speed', short: 'RPM', min: 0, max: 12000, ecu: false },
  speed: { key: 'speed', label: 'Vehicle speed', short: 'SPD', min: 0, max: 140, ecu: false },
  boost: { key: 'boost', label: 'Boost pressure', short: 'BOOST', min: MIN_BOOST, max: MAX_BOOST + 0.3, ecu: true },
  turboRpm: { key: 'turboRpm', label: 'Turbo speed', short: 'TURBO', min: 0, max: 200000, ecu: true },
  coolant: { key: 'coolant', label: 'Coolant temp', short: 'CLT', min: 20, max: 130, warn: THRESHOLDS.coolant.warn, crit: THRESHOLDS.coolant.crit, ecu: true },
  oilTemp: { key: 'oilTemp', label: 'Oil temp', short: 'OIL T', min: 20, max: 150, warn: THRESHOLDS.oilTemp.warn, crit: THRESHOLDS.oilTemp.crit, ecu: true },
  oilPress: { key: 'oilPress', label: 'Oil pressure', short: 'OIL P', min: 0, max: 7, low: true, ecu: true },
  egt: { key: 'egt', label: 'Exhaust gas temp', short: 'EGT', min: 100, max: 1050, warn: THRESHOLDS.egt.warn, crit: THRESHOLDS.egt.crit, ecu: true },
  iat: { key: 'iat', label: 'Intake air temp', short: 'IAT', min: 0, max: 90, warn: THRESHOLDS.iat.warn, crit: THRESHOLDS.iat.crit, ecu: true },
  h2Rate: { key: 'h2Rate', label: 'H₂ flow (est.)', short: 'H₂ g/s', min: 0, max: 2, ecu: true },
  h2Mass: { key: 'h2Mass', label: 'H₂ remaining (est.)', short: 'H₂', min: 0, max: H2_CAPACITY_KG, ecu: true },
  throttle: { key: 'throttle', label: 'Throttle', short: 'TPS', min: 0, max: 1, ecu: true },
  brake: { key: 'brake', label: 'Brake', short: 'BRK', min: 0, max: 1, ecu: false },
  load: { key: 'load', label: 'Engine load', short: 'LOAD', min: 0, max: 1, ecu: true },
  latG: { key: 'latG', label: 'Lateral G', short: 'G LAT', min: -2, max: 2, ecu: false },
  longG: { key: 'longG', label: 'Longitudinal G', short: 'G LON', min: -2, max: 2, ecu: false },
};

export interface Formatted {
  text: string;
  unit: string;
}

export function formatChannel(key: ChannelKey, v: number, units: Units): Formatted {
  switch (key) {
    case 'rpm':
      return { text: Math.round(v / 10) * 10 + '', unit: 'rpm' };
    case 'speed':
      return { text: Math.round(convertSpeed(v, units.speed)) + '', unit: SPEED_LABEL[units.speed] };
    case 'boost': {
      const x = convertBoost(v, units.boost);
      const d = BOOST_DECIMALS[units.boost];
      return { text: (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(d), unit: BOOST_LABEL[units.boost] };
    }
    case 'turboRpm':
      return { text: (v / 1000).toFixed(0), unit: 'krpm' };
    case 'coolant':
    case 'oilTemp':
    case 'egt':
    case 'iat':
      return { text: Math.round(convertTemp(v, units.temp)) + '', unit: TEMP_LABEL[units.temp] };
    case 'oilPress':
      return { text: convertOilPress(v, units.oilPress).toFixed(OIL_DECIMALS[units.oilPress]), unit: OIL_LABEL[units.oilPress] };
    case 'h2Rate':
      return { text: v.toFixed(2), unit: 'g/s' };
    case 'h2Mass':
      return { text: ((v / H2_CAPACITY_KG) * 100).toFixed(0), unit: '%' };
    case 'throttle':
    case 'brake':
    case 'load':
      return { text: Math.round(v * 100) + '', unit: '%' };
    case 'latG':
    case 'longG':
      return { text: v.toFixed(2), unit: 'g' };
  }
}

export const channelValue = (v: Vehicle, key: ChannelKey) => v[key];
