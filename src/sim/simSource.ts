/**
 * Simulation SOURCE ADAPTER: converts the simulation controller state into
 * DashFrames and publishes them to the telemetry store. A real hardware
 * adapter would replace this file and nothing in src/dash would change.
 */
import { useSim } from '../store/sim';
import { useTelemetry } from '../data/telemetry';
import type { ChannelKey, DashFrame, LinkState, Signals, Validity } from '../data/types';
import type { Vehicle } from './engine';

/** Channels the ECU provides (go invalid on ECU error, stale on CAN timeout). */
const ECU_CHANNELS: ChannelKey[] = ['boost', 'turboRpm', 'coolant', 'oilTemp', 'oilPress', 'egt', 'iat', 'h2Rate', 'h2Mass', 'throttle', 'load'];

const link = (f: 'none' | 'warning' | 'critical'): LinkState => (f === 'none' ? 'ok' : f);

function signalsOf(v: Vehicle, pit: boolean): Signals {
  return {
    rpm: v.rpm,
    speed: v.speed,
    gear: v.gear,
    throttle: v.throttle,
    brake: v.brake,
    boost: v.boost,
    turboRpm: v.turboRpm,
    coolant: v.coolant,
    oilTemp: v.oilTemp,
    oilPress: v.oilPress,
    egt: v.egt,
    iat: v.iat,
    h2Mass: v.h2Mass,
    h2Rate: v.h2Rate,
    load: v.load,
    latG: v.latG,
    longG: v.longG,
    shiftCut: v.cut > 0,
    pitLimiter: pit,
  };
}

export function buildFrame(s: ReturnType<typeof useSim.getState>): DashFrame {
  const signals = signalsOf(s.core.v, s.pit);
  const validity: Partial<Record<ChannelKey, Validity>> = {};
  if (s.frozen) {
    const fz = signalsOf(s.frozen, s.pit);
    for (const k of ECU_CHANNELS) {
      (signals as unknown as Record<string, number>)[k] = fz[k];
      validity[k] = 'stale';
    }
  }
  if (s.faults.ecu !== 'none') for (const k of ECU_CHANNELS) validity[k] = 'invalid';
  if (s.faults.sensor !== 'none') validity.iat = 'invalid';

  const c = s.core;
  return {
    t: s.time,
    signals,
    validity,
    timing: {
      lapTime: c.lap.time,
      lapDist: c.lap.dist,
      sectors: c.lap.sectors,
      laps: c.laps,
      bestTime: c.bestTime,
      bestSectors: c.bestSectors,
      delta: c.delta,
    },
    link: {
      source: 'SIMULATION',
      simulated: true,
      running: s.running,
      ecu: link(s.faults.ecu),
      can: link(s.faults.can),
      sensors: link(s.faults.sensor),
      sensorFault: s.faults.sensor !== 'none' ? 'IAT' : null,
    },
    alerts: { coolant: s.faults.coolant, oilPress: s.faults.oilPress, egt: s.faults.egt, generic: s.faults.generic },
    safety: s.safety,
  };
}

/** Start publishing simulation frames. Returns a disconnect function. */
export function connectSimSource(): () => void {
  const publish = () => useTelemetry.getState().publish(buildFrame(useSim.getState()));
  publish();
  return useSim.subscribe(publish);
}
