import { describe, expect, it } from 'vitest';
import { createCore, shiftGear, stepSim, GEAR_TOP_KMH } from '../sim/engine';
import { computeLeds } from '../dash/leds';
import { TRACK } from '../config/track';
import { THEMES } from '../config/themes';

const cfg = { maxRpm: 12000, shiftRpm: 11200, pitLimitKmh: 40 };

function run(seconds: number) {
  let core = createCore();
  let maxRpm = 0, maxSpeed = 0, maxBoost = -9;
  const dt = 1 / 60;
  for (let t = 0; t < seconds; t += dt) {
    core = stepSim(core, { mode: 'auto', throttle: 0, brake: 0, pit: false }, cfg, dt);
    maxRpm = Math.max(maxRpm, core.v.rpm);
    maxSpeed = Math.max(maxSpeed, core.v.speed);
    maxBoost = Math.max(maxBoost, core.v.boost);
  }
  return { core, maxRpm, maxSpeed, maxBoost };
}

describe('simulation', () => {
  it('track is closed and plausible', () => {
    expect(TRACK.length).toBe(1000);
    const minV = Math.min(...TRACK.vAllowed);
    expect(minV * 3.6).toBeGreaterThan(25);
    expect(minV * 3.6).toBeLessThan(70);
  });

  it('auto driver completes plausible laps', () => {
    const { core, maxRpm, maxSpeed, maxBoost } = run(240);
    expect(core.laps.length).toBeGreaterThanOrEqual(3);
    const flying = core.laps.slice(1);
    for (const l of flying) {
      expect(l.time).toBeGreaterThan(40);
      expect(l.time).toBeLessThan(90);
      expect(l.sectors.reduce((a, b) => a + b, 0)).toBeCloseTo(l.time, 6);
    }
    expect(maxRpm).toBeLessThanOrEqual(12000);
    expect(maxSpeed).toBeGreaterThan(70);
    expect(maxSpeed).toBeLessThan(GEAR_TOP_KMH[6]);
    expect(maxBoost).toBeGreaterThan(1.0);
    expect(core.bestTime).toBe(Math.min(...core.laps.map((l) => l.time)));
    expect(core.delta).not.toBeNull();
    expect(core.v.coolant).toBeLessThan(105); // no warnings in normal running
    expect(core.v.egt).toBeLessThan(880);
    console.log('laps', core.laps.map((l) => l.time.toFixed(2)).join(' '), 'vmax', maxSpeed.toFixed(1), 'boost', maxBoost.toFixed(2), 'clt', core.v.coolant.toFixed(1), 'egt', core.v.egt.toFixed(0), 'h2/lap', core.laps[1].h2Used.toFixed(1));
  });

  it('blocks over-revving downshift', () => {
    let core = createCore();
    core = { ...core, v: { ...core.v, gear: 4, speed: 100, rpm: 11300 } };
    const r = shiftGear(core, -1, 12000);
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('OVER-REV BLOCKED');
    expect(shiftGear(core, 1, 12000).core.v.gear).toBe(5);
  });
});

describe('shift LEDs', () => {
  const c = THEMES[0].colors;
  const base = { mode: 'progressive' as const, count: 15, startRpm: 8000, shiftRpm: 11000, flash: true, flashHz: 8 };
  it('off below start, full + flash at shift point', () => {
    expect(computeLeds(7000, base, c).lit.filter(Boolean).length).toBe(0);
    const f = computeLeds(11000, base, c);
    expect(f.lit.every(Boolean)).toBe(true);
    expect(f.flashing).toBe(true);
    expect(computeLeds(9500, base, c).lit.filter(Boolean).length).toBe(8);
  });
  it('converge lights symmetric pairs', () => {
    const f = computeLeds(9000, { ...base, mode: 'converge' }, c);
    expect(f.lit[0]).toBe(true);
    expect(f.lit[14]).toBe(true);
    expect(f.lit[7]).toBe(false);
  });
});
