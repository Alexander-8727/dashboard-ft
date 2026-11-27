/**
 * Plausible-looking (NOT physically validated) vehicle simulation for the
 * dashboard demo. Pure functions: the store owns state, this module computes
 * the next state.
 */
import { TRACK, trackIndex } from './track';

export const IDLE_RPM = 2200;
/** Speed (km/h) reached at max RPM in each gear; index 0 = neutral. */
export const GEAR_TOP_KMH = [0, 52, 72, 90, 106, 120, 132];
export const MAX_GEAR = 6;
export const MAX_BOOST = 1.5; // bar (gauge)
export const MIN_BOOST = -0.55; // bar (gauge), closed-throttle vacuum
export const H2_CAPACITY_KG = 2.0;
export const AMBIENT_C = 24;
export const TRACE_STEP = 10; // m between delta reference points

export interface Vehicle {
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
  h2Mass: number; // kg remaining
  h2Rate: number; // g/s
  load: number; // 0..1
  latG: number;
  longG: number;
  cut: number; // s remaining of shift ignition cut
  limiter: boolean;
}

export interface Lap {
  n: number;
  time: number;
  sectors: [number, number, number];
  h2Used: number; // g
}

export interface LapState {
  time: number;
  dist: number;
  sectors: number[];
  trace: number[];
  h2Start: number;
}

export interface SimCore {
  v: Vehicle;
  lap: LapState;
  laps: Lap[];
  bestTime: number | null;
  bestTrace: number[] | null;
  bestSectors: [number | null, number | null, number | null];
  delta: number | null;
  form: number;
  shiftCooldown: number;
}

export interface SimConfig {
  maxRpm: number;
  shiftRpm: number;
  pitLimitKmh: number;
}

export interface SimInput {
  mode: 'auto' | 'manual';
  throttle: number;
  brake: number;
  pit: boolean;
}

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const approach = (x: number, target: number, tau: number, dt: number) =>
  x + (target - x) * (1 - Math.exp(-dt / Math.max(tau, 1e-4)));

export function createVehicle(): Vehicle {
  return {
    rpm: 0,
    speed: 0,
    gear: 0,
    throttle: 0,
    brake: 0,
    boost: 0,
    turboRpm: 0,
    coolant: 74,
    oilTemp: 80,
    oilPress: 0,
    egt: 160,
    iat: AMBIENT_C,
    h2Mass: H2_CAPACITY_KG,
    h2Rate: 0,
    load: 0,
    latG: 0,
    longG: 0,
    cut: 0,
    limiter: false,
  };
}

export function createCore(): SimCore {
  return {
    v: createVehicle(),
    lap: { time: 0, dist: 0, sectors: [], trace: [0], h2Start: H2_CAPACITY_KG },
    laps: [],
    bestTime: null,
    bestTrace: null,
    bestSectors: [null, null, null],
    delta: null,
    form: 0.975,
    shiftCooldown: 0,
  };
}

export function rpmForSpeed(speedKmh: number, gear: number, maxRpm: number) {
  return gear > 0 ? (speedKmh / GEAR_TOP_KMH[gear]) * maxRpm : 0;
}

export type ShiftResult = { core: SimCore; ok: boolean; reason?: string };

/** Sequential shift with over-rev protection on downshifts. */
export function shiftGear(core: SimCore, dir: 1 | -1, maxRpm: number): ShiftResult {
  const g = clamp(core.v.gear + dir, 0, MAX_GEAR);
  if (g === core.v.gear) return { core, ok: false, reason: dir > 0 ? 'TOP GEAR' : 'NEUTRAL' };
  if (dir < 0 && g > 0 && rpmForSpeed(core.v.speed, g, maxRpm) > maxRpm * 1.02) {
    return { core, ok: false, reason: 'OVER-REV BLOCKED' };
  }
  return { core: { ...core, v: { ...core.v, gear: g, cut: 0.07 }, shiftCooldown: 0.3 }, ok: true };
}

export function selectNeutral(core: SimCore): SimCore {
  return { ...core, v: { ...core.v, gear: 0 } };
}

/** Directly set road speed (manual control); RPM follows the selected gear. */
export function setSpeed(core: SimCore, kmh: number, maxRpm: number): SimCore {
  const v = { ...core.v, speed: Math.max(0, kmh) };
  if (v.gear > 0) v.rpm = Math.min(maxRpm, Math.max(IDLE_RPM, rpmForSpeed(v.speed, v.gear, maxRpm)));
  return { ...core, v };
}

function interpTrace(trace: number[], dist: number, total: number | null) {
  const i = dist / TRACE_STEP;
  const i0 = Math.floor(i);
  const t0 = trace[i0];
  const t1 = i0 + 1 < trace.length ? trace[i0 + 1] : total;
  if (t0 == null) return null;
  if (t1 == null) return t0;
  return t0 + (t1 - t0) * (i - i0);
}

export function stepSim(core: SimCore, input: SimInput, cfg: SimConfig, dt: number): SimCore {
  const v: Vehicle = { ...core.v };
  const maxRpm = cfg.maxRpm;
  let shiftCooldown = Math.max(0, core.shiftCooldown - dt);
  const idx = trackIndex(core.lap.dist);
  const vms0 = v.speed / 3.6;
  const h2Empty = v.h2Mass <= 0;

  // ---- driver ------------------------------------------------------------
  let throttle: number;
  let brake: number;
  if (input.mode === 'auto') {
    if (v.gear === 0 && !h2Empty) {
      v.gear = 1;
      v.cut = 0.1;
    }
    const target = TRACK.vAllowed[idx] * core.form;
    const err = target - vms0;
    if (err > 0.6) {
      throttle = clamp(0.45 + err * 0.3, 0, 1);
      brake = 0;
    } else if (err > -0.6) {
      throttle = 0.28;
      brake = 0;
    } else {
      throttle = 0;
      brake = clamp(0.35 + (-err - 0.6) * 0.35, 0, 1);
    }
  } else {
    throttle = clamp(input.throttle, 0, 1);
    brake = clamp(input.brake, 0, 1);
  }

  if (input.pit) {
    const over = v.speed - cfg.pitLimitKmh;
    if (over > 0) throttle = 0;
    else if (over > -3) throttle = Math.min(throttle, 0.18);
  }

  v.throttle = approach(v.throttle, throttle, 0.05, dt);
  v.brake = approach(v.brake, brake, 0.04, dt);

  if (input.mode === 'auto' && shiftCooldown <= 0) {
    if (v.gear < MAX_GEAR && v.gear > 0 && v.rpm >= cfg.shiftRpm && v.throttle > 0.3) {
      v.gear += 1;
      v.cut = 0.06;
      shiftCooldown = 0.35;
    } else if (
      v.gear > 1 &&
      (v.brake > 0.05 || v.rpm < maxRpm * 0.38) &&
      rpmForSpeed(v.speed, v.gear - 1, maxRpm) < maxRpm * 0.8
    ) {
      v.gear -= 1;
      v.cut = 0.05;
      shiftCooldown = 0.25;
    }
  }

  // ---- longitudinal ------------------------------------------------------
  const f = clamp(v.rpm / maxRpm, 0, 1.05);
  v.cut = Math.max(0, v.cut - dt);
  const cutting = v.cut > 0;
  v.limiter = v.gear > 0 && v.rpm >= maxRpm * 0.995 && v.throttle > 0.2;
  let drive = 0;
  if (v.gear > 0 && !cutting && !h2Empty && !v.limiter) {
    const torque = clamp(1 - 1.3 * (f - 0.68) ** 2, 0.45, 1);
    const boostFrac = clamp(v.boost / MAX_BOOST, 0, 1);
    drive = v.throttle * Math.min(13.5, 700 / GEAR_TOP_KMH[v.gear]) * torque * (0.55 + 0.45 * boostFrac);
  }
  const brakeAcc = vms0 > 0 ? v.brake * 14 : 0;
  const drag = vms0 > 0.05 ? 0.12 + 0.00115 * vms0 * vms0 : 0;
  const acc = drive - brakeAcc - drag;
  const vms = Math.max(0, vms0 + acc * dt);
  v.speed = vms * 3.6;

  // ---- engine speed ------------------------------------------------------
  let rpmTarget: number;
  if (h2Empty) rpmTarget = 0;
  else if (v.gear === 0) rpmTarget = IDLE_RPM + v.throttle * (maxRpm * 0.92 - IDLE_RPM);
  else {
    const wheel = rpmForSpeed(v.speed, v.gear, maxRpm);
    const slip = v.gear === 1 && v.speed < 14 ? IDLE_RPM + v.throttle * 3800 : IDLE_RPM;
    rpmTarget = Math.max(wheel, slip);
  }
  rpmTarget = Math.min(rpmTarget, maxRpm);
  v.rpm = approach(v.rpm, rpmTarget, v.gear === 0 ? 0.12 : 0.045, dt);

  // ---- turbo -------------------------------------------------------------
  const spool = clamp((f - 0.22) / 0.38, 0, 1);
  let boostTarget = h2Empty
    ? 0
    : MIN_BOOST + (0 - MIN_BOOST) * v.throttle + v.throttle * MAX_BOOST * spool;
  if (cutting) boostTarget *= 0.6;
  v.boost = approach(v.boost, boostTarget, boostTarget > v.boost ? 0.45 : 0.18, dt);
  v.turboRpm = h2Empty && v.rpm < 100 ? approach(v.turboRpm, 0, 1.5, dt) : Math.max(0, 18000 + (v.boost - MIN_BOOST) * 74000);

  // ---- thermal / lubrication --------------------------------------------
  const boostNorm = clamp((v.boost - MIN_BOOST) / (MAX_BOOST - MIN_BOOST), 0, 1);
  v.load = h2Empty ? 0 : clamp(v.throttle * (0.35 + 0.65 * boostNorm), 0, 1);
  const engineRunning = v.rpm > 500;
  v.coolant = approach(v.coolant, engineRunning ? 80 + 22 * v.load + (v.speed < 5 ? 6 : 0) : AMBIENT_C, 20, dt);
  v.oilTemp = approach(v.oilTemp, engineRunning ? 88 + 26 * v.load : AMBIENT_C, 30, dt);
  const pTarget = engineRunning ? Math.max(0, 1.0 + 4.4 * Math.pow(f, 0.8) - (v.oilTemp - 95) * 0.012) : 0;
  v.oilPress = approach(v.oilPress, pTarget, 0.12, dt);
  const egtTarget = engineRunning ? 360 + 480 * v.load + 80 * f : AMBIENT_C + 40;
  v.egt = approach(v.egt, egtTarget, egtTarget > v.egt ? 0.8 : 2.2, dt);
  const iatTarget = AMBIENT_C + (32 * Math.max(0, v.boost)) / MAX_BOOST - Math.min(v.speed, 100) * 0.04;
  v.iat = approach(v.iat, iatTarget, 5, dt);

  // ---- hydrogen (simulated estimate) -------------------------------------
  v.h2Rate = h2Empty || !engineRunning ? 0 : (0.04 + 1.7 * v.load * (0.3 + 0.7 * f)) * (cutting ? 0.3 : 1);
  v.h2Mass = Math.max(0, v.h2Mass - (v.h2Rate * dt) / 1000);

  // ---- g forces ----------------------------------------------------------
  v.latG = (vms * vms * TRACK.kappa[idx]) / 9.81;
  v.longG = acc / 9.81;

  // ---- lap timing ----------------------------------------------------------
  let lap: LapState = { ...core.lap };
  let { laps, bestTime, bestTrace, bestSectors, form } = core;
  const ds = vms * dt;
  lap.time += dt;
  lap.dist += ds;
  while (lap.trace.length * TRACE_STEP <= lap.dist && lap.trace.length * TRACE_STEP < TRACK.length) {
    const mark = lap.trace.length * TRACE_STEP;
    const back = ds > 0 ? (lap.dist - mark) / ds : 0;
    lap.trace.push(lap.time - back * dt);
  }
  if (lap.sectors.length < 2) {
    const mark = TRACK.sectors[lap.sectors.length];
    if (lap.dist >= mark) {
      const back = ds > 0 ? (lap.dist - mark) / ds : 0;
      const cross = lap.time - back * dt;
      const prev = lap.sectors.reduce((a, b) => a + b, 0);
      lap.sectors = [...lap.sectors, cross - prev];
    }
  }
  if (lap.dist >= TRACK.length) {
    const over = lap.dist - TRACK.length;
    const tOver = vms > 0 ? over / vms : 0;
    const time = lap.time - tOver;
    const s1 = lap.sectors[0] ?? time / 3;
    const s2 = lap.sectors[1] ?? time / 3;
    const done: Lap = {
      n: laps.length ? laps[laps.length - 1].n + 1 : 1,
      time,
      sectors: [s1, s2, time - s1 - s2],
      h2Used: (lap.h2Start - v.h2Mass) * 1000,
    };
    laps = [...laps, done].slice(-200);
    if (bestTime == null || time < bestTime) {
      bestTime = time;
      bestTrace = lap.trace;
    }
    bestSectors = bestSectors.map((b, i) => (b == null ? done.sectors[i] : Math.min(b, done.sectors[i]))) as SimCore['bestSectors'];
    lap = { time: tOver, dist: over, sectors: [], trace: [0], h2Start: v.h2Mass };
    form = 0.962 + Math.random() * 0.032;
  }

  const ref = bestTrace ? interpTrace(bestTrace, lap.dist, bestTime) : null;
  const delta = ref == null ? null : lap.time - ref;

  return { v, lap, laps, bestTime, bestTrace, bestSectors, delta, form, shiftCooldown };
}
