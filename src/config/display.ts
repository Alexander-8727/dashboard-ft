/**
 * Physical display geometry.
 *
 * The dashboard is laid out in "design pixels" at a fixed density of
 * PX_PER_MM, so every font size and element has a known physical size on the
 * real screen (16 px = 4 mm). The rendered result is then scaled uniformly to
 * whatever preview window or physical panel resolution is used.
 */
export const PX_PER_MM = 4;

export interface ScrewConfig {
  count: 0 | 4 | 6;
  /** Distance from the opening edge to the screw centre (mm). */
  offsetMm: number;
  diameterMm: number;
}

/** Normalised (0..1) photo coordinates of the opening corners: TL, TR, BR, BL. */
export type Corners = [[number, number], [number, number], [number, number], [number, number]];

export interface DisplayConfig {
  /** Visible opening of the steering-wheel display mount (mm). */
  widthMm: number;
  heightMm: number;
  /** Area hidden behind the mounting frame on each side (mm). */
  marginXmm: number;
  marginYmm: number;
  screws: ScrewConfig;
  /** Draw the usable-area outline and dimensions in previews. */
  guides: boolean;
  /** Photo calibration; null = not calibrated yet. */
  corners: Corners | null;
}

export const DISPLAY_PRESETS: { id: string; label: string; widthMm: number; heightMm: number; note: string }[] = [
  { id: 'opening', label: 'Wheel opening', widthMm: 180, heightMm: 85, note: 'Provisional 180 × 80–90 mm measurement' },
  { id: '7in', label: '7″ 5:3 panel', widthMm: 154, heightMm: 86, note: '800×480 active area ≈ 154 × 86 mm' },
  { id: '5in', label: '5″ 5:3 panel', widthMm: 108, heightMm: 65, note: '800×480 active area ≈ 108 × 65 mm' },
];

export const ASPECT_PRESETS: { label: string; ratio: number }[] = [
  { label: '2.12:1', ratio: 180 / 85 },
  { label: '2:1', ratio: 2 },
  { label: '16:9', ratio: 16 / 9 },
  { label: '5:3', ratio: 5 / 3 },
];

export const DEFAULT_DISPLAY: DisplayConfig = {
  widthMm: 180,
  heightMm: 85,
  marginXmm: 2,
  marginYmm: 2,
  screws: { count: 4, offsetMm: 6, diameterMm: 3 },
  guides: false,
  corners: null,
};

export function screenPx(d: DisplayConfig) {
  return {
    w: Math.round(d.widthMm * PX_PER_MM),
    h: Math.round(d.heightMm * PX_PER_MM),
    mx: Math.round(d.marginXmm * PX_PER_MM),
    my: Math.round(d.marginYmm * PX_PER_MM),
  };
}

/** Smallest usable canvas (design px) the layouts are designed for. */
export const MIN_LAYOUT_W = 600;
export const MIN_LAYOUT_H = 300;

/**
 * Content scale for openings smaller than the layout minimum. 1 = physical
 * sizes as designed; < 1 = everything shrinks uniformly so nothing is cut off.
 */
export function contentScale(d: DisplayConfig) {
  const { w, h, mx, my } = screenPx(d);
  return Math.min(1, (w - 2 * mx) / MIN_LAYOUT_W, (h - 2 * my) / MIN_LAYOUT_H);
}
