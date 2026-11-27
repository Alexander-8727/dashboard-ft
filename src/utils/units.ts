import type { BoostUnit, OilPressUnit, SpeedUnit, TempUnit } from '../types';

/** Exact conversion factors. 1 mile = 1.609344 km, 1 psi = 6.894757293168 kPa. */
export const KMH_PER_MPH = 1.609344;
export const KPA_PER_BAR = 100;
export const KPA_PER_PSI = 6.894757293168;
export const PSI_PER_BAR = KPA_PER_BAR / KPA_PER_PSI; // ≈ 14.5037738

export const kmhToMph = (kmh: number) => kmh / KMH_PER_MPH;
export const barToKpa = (bar: number) => bar * KPA_PER_BAR;
export const barToPsi = (bar: number) => bar * PSI_PER_BAR;
export const cToF = (c: number) => (c * 9) / 5 + 32;

export function convertSpeed(kmh: number, unit: SpeedUnit) {
  return unit === 'mph' ? kmhToMph(kmh) : kmh;
}
export function convertBoost(bar: number, unit: BoostUnit) {
  if (unit === 'kpa') return barToKpa(bar);
  if (unit === 'psi') return barToPsi(bar);
  return bar;
}
export function convertTemp(c: number, unit: TempUnit) {
  return unit === 'f' ? cToF(c) : c;
}
export function convertOilPress(bar: number, unit: OilPressUnit) {
  return unit === 'psi' ? barToPsi(bar) : bar;
}

export const SPEED_LABEL: Record<SpeedUnit, string> = { kmh: 'km/h', mph: 'mph' };
export const BOOST_LABEL: Record<BoostUnit, string> = { bar: 'bar', kpa: 'kPa', psi: 'psi' };
export const TEMP_LABEL: Record<TempUnit, string> = { c: '°C', f: '°F' };
export const OIL_LABEL: Record<OilPressUnit, string> = { bar: 'bar', psi: 'psi' };

/** Decimal places that keep each unit readable at a glance. */
export const BOOST_DECIMALS: Record<BoostUnit, number> = { bar: 2, kpa: 0, psi: 1 };
export const OIL_DECIMALS: Record<OilPressUnit, number> = { bar: 1, psi: 0 };
