export type PageId = 'driver' | 'engine' | 'telemetry' | 'laps' | 'settings';
export type ScreenPage = Exclude<PageId, 'settings'>;
export type LayoutId = 'race' | 'minimal' | 'endurance' | 'engineering';
export type ViewMode = 'wheel' | 'screen';

export type SpeedUnit = 'kmh' | 'mph';
export type BoostUnit = 'bar' | 'kpa' | 'psi';
export type TempUnit = 'c' | 'f';
export type OilPressUnit = 'bar' | 'psi';

export interface Units {
  speed: SpeedUnit;
  boost: BoostUnit;
  temp: TempUnit;
  oilPress: OilPressUnit;
}

/** Dashboard elements that can be shown or hidden individually. */
export type ParamKey =
  | 'shiftLeds'
  | 'rpm'
  | 'gear'
  | 'speed'
  | 'boost'
  | 'turboRpm'
  | 'lapTime'
  | 'lastLap'
  | 'bestLap'
  | 'delta'
  | 'lapCount'
  | 'coolant'
  | 'oilTemp'
  | 'oilPress'
  | 'egt'
  | 'iat'
  | 'h2'
  | 'ecu'
  | 'sensors'
  | 'can'
  | 'vehicleStatus'
  | 'warnings'
  | 'safety';

export type LedMode = 'progressive' | 'converge' | 'stage';

export type Tone = 'ok' | 'info' | 'warn' | 'crit' | 'off';

export type Level = 'normal' | 'warning' | 'critical';

export interface ThemeColors {
  primary: string;
  secondary: string;
  accent: string;
  warning: string;
  critical: string;
  background: string;
  surface: string;
  text: string;
  ledLow: string;
  ledMid: string;
  ledHigh: string;
  ledFlash: string;
}

export interface ThemePreset {
  id: string;
  name: string;
  colors: ThemeColors;
}

export interface RpmConfig {
  /** Lowest RPM shown on gauges. */
  displayMin: number;
  /** Rev limit / gauge maximum. */
  max: number;
  /** Start of red zone on gauges. */
  redline: number;
}

export interface ShiftConfig {
  mode: LedMode;
  count: number;
  /** First LED lights at this RPM. */
  startRpm: number;
  /** All LEDs lit + flash (shift point). Auto driver also shifts here. */
  shiftRpm: number;
  flash: boolean;
  flashHz: number;
}

export interface SizeConfig {
  gear: number;
  speed: number;
  rpm: number;
  lap: number;
}

export interface WheelParts {
  leds: boolean;
  buttons: boolean;
  rotaries: boolean;
  paddles: boolean;
}
