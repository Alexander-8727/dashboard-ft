import { useMemo } from 'react';
import { useSim } from '../store/sim';
import { useSettings } from '../store/settings';
import { CHANNELS, formatChannel, type ChannelKey, type Formatted } from '../config/channels';
import type { Vehicle } from '../sim/engine';
import { channelLevel, evaluateWarnings, LEVEL_RANK, type ActiveWarning } from '../sim/warnings';
import type { Level, ParamKey } from '../types';

const ECU_KEYS = (Object.keys(CHANNELS) as ChannelKey[]).filter((k) => CHANNELS[k].ecu);

/** Vehicle as the dashboard "receives" it: engine data frozen while CAN times out. */
export function useDisplay(): Vehicle {
  const v = useSim((s) => s.core.v);
  const frozen = useSim((s) => s.frozen);
  return useMemo(() => {
    if (!frozen) return v;
    const out = { ...v };
    for (const k of ECU_KEYS) out[k] = frozen[k];
    return out;
  }, [v, frozen]);
}

export interface ChannelView extends Formatted {
  value: number;
  valid: boolean;
  stale: boolean;
  level: Level;
}

export function useChannel(key: ChannelKey): ChannelView {
  const v = useDisplay();
  const units = useSettings((s) => s.units);
  const maxRpm = useSettings((s) => s.rpm.max);
  const faults = useSim((s) => s.faults);
  const frozen = useSim((s) => s.frozen);
  const def = CHANNELS[key];
  const valid = !(def.ecu && faults.ecu !== 'none') && !(key === 'iat' && faults.sensor !== 'none');
  const f = formatChannel(key, v[key], units);
  return {
    value: v[key],
    text: valid ? f.text : '---',
    unit: f.unit,
    valid,
    stale: !!frozen && def.ecu,
    level: valid ? channelLevel(key, v, maxRpm, faults) : 'normal',
  };
}

export function useWarnings(): ActiveWarning[] {
  const v = useDisplay();
  const faults = useSim((s) => s.faults);
  const maxRpm = useSettings((s) => s.rpm.max);
  return evaluateWarnings(v, faults, maxRpm);
}

/** Warnings not yet acknowledged at their current level. */
export function useUnackedWarnings(): ActiveWarning[] {
  const all = useWarnings();
  const acked = useSim((s) => s.acked);
  return all.filter((w) => {
    const a = acked[w.def.id];
    return !a || LEVEL_RANK[w.level] > LEVEL_RANK[a];
  });
}

export function useVis(): Record<ParamKey, boolean> & { turbo: boolean } {
  const visible = useSettings((s) => s.visible);
  const sensor = useSettings((s) => s.turboRpmSensor);
  return useMemo(() => ({ ...visible, turbo: visible.turboRpm && sensor }), [visible, sensor]);
}

export type SysStatus = { text: string; tone: 'ok' | 'warn' | 'crit' | 'off' | 'info' };

export function useSystemStatus() {
  const faults = useSim((s) => s.faults);
  const running = useSim((s) => s.running);
  const pit = useSim((s) => s.pit);
  const v = useSim((s) => s.core.v);
  const warnings = useWarnings();
  const tone = (f: string): SysStatus['tone'] => (f === 'critical' ? 'crit' : 'warn');

  const ecu: SysStatus = faults.ecu !== 'none' ? { text: 'COMM ERR', tone: tone(faults.ecu) } : { text: 'OK', tone: 'ok' };
  const sensors: SysStatus =
    faults.sensor !== 'none' ? { text: 'IAT FAULT', tone: tone(faults.sensor) } : { text: '12/12 OK', tone: 'ok' };
  const can: SysStatus = faults.can !== 'none' ? { text: 'TIMEOUT', tone: tone(faults.can) } : { text: '1 Mbit OK', tone: 'ok' };
  const validity: SysStatus =
    faults.ecu !== 'none'
      ? { text: 'INVALID', tone: 'crit' }
      : faults.can !== 'none'
        ? { text: 'STALE', tone: 'warn' }
        : { text: 'SIM VALID', tone: 'info' };
  let vehicle: SysStatus;
  if (!running) vehicle = { text: 'STANDBY', tone: 'off' };
  else if (v.h2Mass <= 0) vehicle = { text: 'H₂ EMPTY', tone: 'crit' };
  else if (warnings.some((w) => w.level === 'critical')) vehicle = { text: 'CHECK ENG', tone: 'crit' };
  else if (pit) vehicle = { text: 'PIT LIMIT', tone: 'info' };
  else if (v.speed < 1) vehicle = { text: 'IDLE', tone: 'ok' };
  else vehicle = { text: 'RUNNING', tone: 'ok' };
  return { ecu, sensors, can, validity, vehicle };
}
