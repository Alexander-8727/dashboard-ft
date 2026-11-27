import { describe, expect, it } from 'vitest';
import { barToKpa, barToPsi, cToF, kmhToMph, convertBoost, convertOilPress } from '../utils/units';
import { fmtLap, fmtDelta } from '../utils/format';

describe('unit conversions', () => {
  it('speed', () => {
    expect(kmhToMph(160.9344)).toBeCloseTo(100, 9);
    expect(kmhToMph(0)).toBe(0);
  });
  it('pressure', () => {
    expect(barToKpa(1)).toBe(100);
    expect(barToPsi(1)).toBeCloseTo(14.5037738, 6);
    expect(convertBoost(-0.5, 'kpa')).toBe(-50);
    expect(convertOilPress(6.894757293168 / 100, 'psi')).toBeCloseTo(1, 9);
  });
  it('temperature', () => {
    expect(cToF(0)).toBe(32);
    expect(cToF(100)).toBe(212);
    expect(cToF(-40)).toBe(-40);
  });
});

describe('formatting', () => {
  it('lap', () => {
    expect(fmtLap(65.4321)).toBe('1:05.432');
    expect(fmtLap(59.9999)).toBe('0:59.999');
    expect(fmtLap(null)).toBe('-:--.---');
  });
  it('delta', () => {
    expect(fmtDelta(-0.256)).toBe('−0.26');
    expect(fmtDelta(1.2)).toBe('+1.20');
  });
});
