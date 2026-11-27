import { useEffect, type CSSProperties } from 'react';
import { useSettings } from '../store/settings';
import { useWarnings } from './hooks';
import { useDashUi } from './uiStore';
import { DriverLayout } from './layouts';
import { ScreenPageView } from './pages';
import { contentScale, screenPx } from '../config/display';
import type { ScreenPage, ThemeColors } from '../types';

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

export function useScreenSize() {
  return screenPx(useSettings((s) => s.display));
}

/**
 * The physical dash display. Its size is the mounting opening in mm at
 * PX_PER_MM; content is confined to the usable area inside the margins.
 */
export function Screen({ page, guides }: { page: ScreenPage; guides?: boolean }) {
  const colors = useSettings((s) => s.colors);
  const brightness = useSettings((s) => s.brightness);
  const layout = useSettings((s) => s.layout);
  const display = useSettings((s) => s.display);
  const { w, h, mx, my } = screenPx(display);
  const k = contentScale(display);
  const toast = useDashUi((s) => s.toast);
  const warnings = useWarnings();
  const syncAcks = useDashUi((s) => s.syncAcks);
  const crit = warnings.some((x) => x.level === 'critical');
  const ids = warnings.map((x) => x.def.id).join(',');
  useEffect(() => {
    syncAcks(ids ? (ids.split(',') as never[]) : []);
  }, [ids, syncAcks]);

  return (
    <div className="screen" style={{ width: w, height: h, ...themeVars(colors) }}>
      <div
        className={'screen-inner' + (crit ? ' crit-frame' : '')}
        style={{
          left: mx,
          top: my,
          // small openings: lay out on the minimum canvas, then scale down to fit
          width: (w - 2 * mx) / k,
          height: (h - 2 * my) / k,
          transform: k < 1 ? `scale(${k})` : undefined,
          transformOrigin: '0 0',
          filter: brightness < 1 ? `brightness(${brightness})` : undefined,
        }}
      >
        {page === 'driver' ? <DriverLayout id={layout} /> : <ScreenPageView page={page} />}
        {toast && (
          <div key={toast.id} className="screen-toast">
            {toast.text}
          </div>
        )}
      </div>
      {guides && (
        <div className="screen-guides" style={{ left: mx, right: mx, top: my, bottom: my }}>
          <span>USABLE AREA</span>
        </div>
      )}
    </div>
  );
}
