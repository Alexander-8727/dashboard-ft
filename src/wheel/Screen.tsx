import type { CSSProperties } from 'react';
import { useSettings } from '../store/settings';
import { useSim } from '../store/sim';
import { useWarnings } from '../hooks/useDash';
import { DriverLayout } from '../layouts/Layouts';
import { ScreenPageView } from '../pages/ScreenPages';
import type { ScreenPage, ThemeColors } from '../types';

export const SCREEN_W = 800;
export const SCREEN_H = 480;

export function themeVars(c: ThemeColors): CSSProperties {
  return {
    '--c-primary': c.primary,
    '--c-secondary': c.secondary,
    '--c-accent': c.accent,
    '--c-warning': c.warning,
    '--c-critical': c.critical,
    '--c-bg': c.background,
    '--c-surface': c.surface,
    '--c-text': c.text,
    '--c-led-low': c.ledLow,
    '--c-led-mid': c.ledMid,
    '--c-led-high': c.ledHigh,
    '--c-led-flash': c.ledFlash,
  } as CSSProperties;
}

/** The 800×480 dash display. All pages and layouts render inside it. */
export function Screen({ page }: { page: ScreenPage }) {
  const colors = useSettings((s) => s.colors);
  const brightness = useSettings((s) => s.brightness);
  const layout = useSettings((s) => s.layout);
  const toast = useSim((s) => s.toast);
  const crit = useWarnings().some((w) => w.level === 'critical');
  return (
    <div className={'screen' + (crit ? ' crit-frame' : '')} style={themeVars(colors)}>
      <div className="screen-inner" style={brightness < 1 ? { filter: `brightness(${brightness})` } : undefined}>
        {page === 'driver' ? <DriverLayout id={layout} /> : <ScreenPageView page={page} />}
        {toast && (
          <div key={toast.id} className="screen-toast">
            {toast.text}
          </div>
        )}
      </div>
    </div>
  );
}
