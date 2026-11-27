import { useMemo } from 'react';
import { useTelemetry } from '../data/telemetry';
import type { DashFrame } from '../data/types';
import { useSettings } from '../store/settings';
import { CHANNELS, formatChannel, type ChannelKey, type Formatted } from '../config/channels';
import { channelLevel, evaluateWarnings, LEVEL_RANK, type ActiveWarning } from './warnings';
import { useDashUi } from './uiStore';
import type { Level, ParamKey } from '../types';

/** Select from the latest frame. */
export function useFrame<T>(sel: (f: DashFrame) => T): T {
  return useTelemetry((s) => sel(s.frame));
}

export const useSignals = () => useFrame((f) => f.signals);
export const useTiming = () => useFrame((f) => f.timing);

export interface ChannelView extends Formatted {
  value: number;
  valid: boolean;
  stale: boolean;
  level: Level;
}

export function useChannel(key: ChannelKey): ChannelView {
  const frame = useTelemetry((s) => s.frame);
  const units = useSettings((s) => s.units);
  const maxRpm = useSettings((s) => s.rpm.max);
  const value = frame.signals[key];
  const validity = frame.validity[key] ?? 'ok';
  const valid = validity !== 'invalid';
  const f = formatChannel(key, value, units);
  return {
    value,
    text: valid ? f.text : '---',
    unit: f.unit,
    valid,
    stale: validity === 'stale',
    level: valid ? channelLevel(key, frame, maxRpm) : 'normal',
  };
}

export function useWarnings(): ActiveWarning[] {
  const frame = useTelemetry((s) => s.frame);
  const maxRpm = useSettings((s) => s.rpm.max);
  return useMemo(() => evaluateWarnings(frame, maxRpm), [frame, maxRpm]);
}

/** Warnings not yet acknowledged at their current level. */
export function useUnackedWarnings(): ActiveWarning[] {
  const all = useWarnings();
  const acked = useDashUi((s) => s.acked);
  return all.filter((w) => {
    const a = acked[w.def.id];
    return !a || LEVEL_RANK[w.level] > LEVEL_RANK[a];
  });
}

/** Acknowledge everything currently active (wheel ACK button / A key). */
export function ackAll() {
  const frame = useTelemetry.getState().frame;
  const ws = evaluateWarnings(frame, useSettings.getState().rpm.max);
  useDashUi.getState().ack(ws.map((w) => ({ id: w.def.id, level: w.level })));
}

export function useVis(): Record<ParamKey, boolean> & { turbo: boolean } {
  const visible = useSettings((s) => s.visible);
  const sensor = useSettings((s) => s.turboRpmSensor);
  return useMemo(() => ({ ...visible, turbo: visible.turboRpm && sensor }), [visible, sensor]);
}

export { CHANNELS };

export type SysStatus = { text: string; tone: 'ok' | 'warn' | 'crit' | 'off' | 'info' };

export function useSystemStatus() {
  const link = useFrame((f) => f.link);
  const s = useSignals();
  const validity = useFrame((f) => f.validity);
  const warnings = useWarnings();
  const tone = (l: string): SysStatus['tone'] => (l === 'critical' ? 'crit' : 'warn');

  const ecu: SysStatus = link.ecu !== 'ok' ? { text: 'COMM ERR', tone: tone(link.ecu) } : { text: 'OK', tone: 'ok' };
  const sensors: SysStatus =
    link.sensors !== 'ok' ? { text: `${link.sensorFault ?? 'SENS'} FAULT`, tone: tone(link.sensors) } : { text: 'OK', tone: 'ok' };
  const can: SysStatus = link.can !== 'ok' ? { text: 'TIMEOUT', tone: tone(link.can) } : { text: 'OK', tone: 'ok' };
  const anyInvalid = Object.values(validity).includes('invalid');
  const anyStale = Object.values(validity).includes('stale');
  const validityStatus: SysStatus = anyInvalid
    ? { text: 'INVALID', tone: 'crit' }
    : anyStale
      ? { text: 'STALE', tone: 'warn' }
      : { text: link.simulated ? 'SIM' : 'LIVE', tone: 'info' };
  let vehicle: SysStatus;
  if (!link.running) vehicle = { text: 'STANDBY', tone: 'off' };
  else if (s.h2Mass <= 0) vehicle = { text: 'H₂ EMPTY', tone: 'crit' };
  else if (warnings.some((w) => w.level === 'critical')) vehicle = { text: 'CHECK', tone: 'crit' };
  else if (s.pitLimiter) vehicle = { text: 'PIT', tone: 'info' };
  else if (s.speed < 1) vehicle = { text: 'IDLE', tone: 'ok' };
  else vehicle = { text: 'RUN', tone: 'ok' };
  return { ecu, sensors, can, validity: validityStatus, vehicle };
}
