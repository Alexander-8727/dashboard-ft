import type { LayoutId, ParamKey, ScreenPage } from '../types';

export const PARAMS: { key: ParamKey; label: string; group: 'Driver' | 'Engine' | 'System' }[] = [
  { key: 'shiftLeds', label: 'Shift LEDs (on screen)', group: 'Driver' },
  { key: 'rpm', label: 'RPM', group: 'Driver' },
  { key: 'gear', label: 'Gear', group: 'Driver' },
  { key: 'speed', label: 'Speed', group: 'Driver' },
  { key: 'boost', label: 'Turbo boost', group: 'Driver' },
  { key: 'lapTime', label: 'Lap timer', group: 'Driver' },
  { key: 'lastLap', label: 'Last lap', group: 'Driver' },
  { key: 'bestLap', label: 'Best lap', group: 'Driver' },
  { key: 'delta', label: 'Delta', group: 'Driver' },
  { key: 'lapCount', label: 'Lap counter', group: 'Driver' },
  { key: 'coolant', label: 'Coolant temp', group: 'Engine' },
  { key: 'oilTemp', label: 'Oil temp', group: 'Engine' },
  { key: 'oilPress', label: 'Oil pressure', group: 'Engine' },
  { key: 'egt', label: 'Exhaust gas temp', group: 'Engine' },
  { key: 'iat', label: 'Intake air temp', group: 'Engine' },
  { key: 'turboRpm', label: 'Turbo RPM', group: 'Engine' },
  { key: 'h2', label: 'H₂ consumption est.', group: 'Engine' },
  { key: 'ecu', label: 'ECU status', group: 'System' },
  { key: 'sensors', label: 'Sensor status', group: 'System' },
  { key: 'can', label: 'CAN status', group: 'System' },
  { key: 'vehicleStatus', label: 'Vehicle status', group: 'System' },
  { key: 'warnings', label: 'Warnings', group: 'System' },
  { key: 'safety', label: 'Safety status (SIM)', group: 'System' },
];

export const LAYOUTS: { id: LayoutId; name: string; short: string; description: string }[] = [
  { id: 'race', name: 'Race', short: 'RACE', description: 'Central RPM arc, gear, speed, boost, lap & delta.' },
  { id: 'minimal', name: 'Minimal', short: 'MIN', description: 'RPM, LEDs, gear, speed. Critical warnings only.' },
  { id: 'endurance', name: 'Endurance', short: 'END', description: 'Laps, delta, temps, oil pressure, H₂ estimate.' },
  { id: 'engineering', name: 'Engineering', short: 'ENG', description: 'Every channel plus ECU / sensor / CAN status.' },
];

export const SCREEN_PAGES: { id: ScreenPage; label: string }[] = [
  { id: 'driver', label: 'DRIVER' },
  { id: 'engine', label: 'ENGINE' },
  { id: 'telemetry', label: 'TELEMETRY' },
  { id: 'laps', label: 'LAP DATA' },
];
