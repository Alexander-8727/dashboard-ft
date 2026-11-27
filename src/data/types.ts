/**
 * DATA CONTRACT between any vehicle data source and the dashboard.
 *
 * The visualization layer (src/dash) only ever reads a DashFrame. It never
 * knows whether the frame came from the built-in simulation or from a future
 * adapter (CAN gateway, logger replay, ECU bridge…). See src/data/README.md.
 */
import type { Level, Tone } from '../types';

/** Engine / chassis signals in SI-ish internal units. */
export interface Signals {
  rpm: number;
  speed: number; // km/h
  gear: number; // 0 = N
  throttle: number; // 0..1
  brake: number; // 0..1
  boost: number; // bar gauge
  turboRpm: number;
  coolant: number; // °C
  oilTemp: number; // °C
  oilPress: number; // bar
  egt: number; // °C
  iat: number; // °C
  h2Mass: number; // kg remaining (estimate)
  h2Rate: number; // g/s (estimate)
  load: number; // 0..1
  latG: number;
  longG: number;
  shiftCut: boolean;
  pitLimiter: boolean;
}

export type ChannelKey = Exclude<keyof Signals, 'gear' | 'shiftCut' | 'pitLimiter'>;

export interface LapRecord {
  n: number;
  time: number;
  sectors: [number, number, number];
  h2Used: number; // g
}

export interface Timing {
  lapTime: number;
  lapDist: number; // m from start line
  sectors: number[]; // completed sector times of current lap
  laps: LapRecord[];
  bestTime: number | null;
  bestSectors: [number | null, number | null, number | null];
  delta: number | null;
}

export type Validity = 'ok' | 'invalid' | 'stale';
export type LinkState = 'ok' | 'warning' | 'critical';

export interface LinkStatus {
  /** Human-readable name of the active source, e.g. "SIMULATION". */
  source: string;
  simulated: boolean;
  /** Source is producing live data. */
  running: boolean;
  ecu: LinkState;
  can: LinkState;
  sensors: LinkState;
  /** Name of the failed sensor, if any. */
  sensorFault: string | null;
}

/** Alerts asserted by the source itself (ECU flags, or demo injection). */
export type AlertId = 'coolant' | 'oilPress' | 'egt' | 'generic';
export type Asserted = 'none' | Exclude<Level, 'normal'>;

export interface SafetyState {
  label: string;
  tone: Tone;
}

/** A status indicator supplied by the source. In this prototype: simulated only. */
export interface SafetyIndicator {
  id: string;
  label: string;
  description: string;
  states: SafetyState[];
  index: number;
  enabled: boolean;
  custom?: boolean;
}

export interface DashFrame {
  /** Source time in seconds; decreasing time = session reset. */
  t: number;
  signals: Signals;
  validity: Partial<Record<ChannelKey, Validity>>;
  timing: Timing;
  link: LinkStatus;
  alerts: Record<AlertId, Asserted>;
  safety: SafetyIndicator[];
}

export function emptyFrame(): DashFrame {
  return {
    t: 0,
    signals: {
      rpm: 0,
      speed: 0,
      gear: 0,
      throttle: 0,
      brake: 0,
      boost: 0,
      turboRpm: 0,
      coolant: 0,
      oilTemp: 0,
      oilPress: 0,
      egt: 0,
      iat: 0,
      h2Mass: 0,
      h2Rate: 0,
      load: 0,
      latG: 0,
      longG: 0,
      shiftCut: false,
      pitLimiter: false,
    },
    validity: {},
    timing: { lapTime: 0, lapDist: 0, sectors: [], laps: [], bestTime: null, bestSectors: [null, null, null], delta: null },
    link: { source: 'NO SOURCE', simulated: false, running: false, ecu: 'ok', can: 'ok', sensors: 'ok', sensorFault: null },
    alerts: { coolant: 'none', oilPress: 'none', egt: 'none', generic: 'none' },
    safety: [],
  };
}
