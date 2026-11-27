import type { Tone } from '../types';

export interface SafetyState {
  label: string;
  tone: Tone;
}

/**
 * A SIMULATED demonstration status indicator. The prototype does not read,
 * verify or monitor any real safety signal.
 */
export interface SafetyIndicator {
  id: string;
  label: string;
  description: string;
  states: SafetyState[];
  index: number;
  enabled: boolean;
  custom?: boolean;
}

export const GENERIC_STATES: SafetyState[] = [
  { label: 'OK', tone: 'ok' },
  { label: 'WARN', tone: 'warn' },
  { label: 'FAULT', tone: 'crit' },
  { label: 'OFF', tone: 'off' },
];

export const DEFAULT_SAFETY: SafetyIndicator[] = [
  {
    id: 'h2smd',
    label: 'H₂SMD',
    description: 'Hydrogen safety monitoring (simulated)',
    states: [
      { label: 'OK', tone: 'ok' },
      { label: 'H₂ WARN', tone: 'warn' },
      { label: 'H₂ ALARM', tone: 'crit' },
      { label: 'OFF', tone: 'off' },
    ],
    index: 0,
    enabled: true,
  },
  {
    id: 'ams',
    label: 'AMS',
    description: 'Accumulator management (simulated)',
    states: [
      { label: 'OK', tone: 'ok' },
      { label: 'FAULT', tone: 'crit' },
      { label: 'OFF', tone: 'off' },
    ],
    index: 0,
    enabled: true,
  },
  {
    id: 'imd',
    label: 'IMD',
    description: 'Insulation monitoring (simulated)',
    states: [
      { label: 'OK', tone: 'ok' },
      { label: 'FAULT', tone: 'crit' },
      { label: 'OFF', tone: 'off' },
    ],
    index: 0,
    enabled: true,
  },
  {
    id: 'ts',
    label: 'TS',
    description: 'Tractive / high-voltage system state (simulated)',
    states: [
      { label: 'OFF', tone: 'off' },
      { label: 'PRECHG', tone: 'info' },
      { label: 'ACTIVE', tone: 'warn' },
    ],
    index: 0,
    enabled: true,
  },
  {
    id: 'r2d',
    label: 'R2D',
    description: 'Ready-to-drive state (simulated)',
    states: [
      { label: 'NOT RDY', tone: 'off' },
      { label: 'READY', tone: 'ok' },
    ],
    index: 1,
    enabled: true,
  },
];

export const TONE_VAR: Record<Tone, string> = {
  ok: 'var(--good)',
  info: 'var(--c-accent)',
  warn: 'var(--c-warning)',
  crit: 'var(--c-critical)',
  off: 'var(--c-secondary)',
};
