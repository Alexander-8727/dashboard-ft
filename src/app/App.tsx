import { useSettings } from '../store/settings';
import { useSim } from '../store/sim';
import { useSimLoop } from '../hooks/useSimLoop';
import { useKeyboard } from '../hooks/useKeyboard';
import { Scaler } from '../components/Scaler';
import { SteeringWheel, WHEEL_H, WHEEL_W } from '../wheel/SteeringWheel';
import { Screen, SCREEN_H, SCREEN_W, themeVars } from '../wheel/Screen';
import { SettingsPanel } from '../settings/SettingsPanel';
import { ControlDock } from './SimControls';
import { Segmented } from '../settings/controls';
import type { PageId, ScreenPage } from '../types';

const TABS: { id: PageId; label: string }[] = [
  { id: 'driver', label: 'DRIVER' },
  { id: 'engine', label: 'ENGINE' },
  { id: 'telemetry', label: 'TELEMETRY' },
  { id: 'laps', label: 'LAP DATA' },
  { id: 'settings', label: 'SETTINGS' },
];

function TopBar() {
  const page = useSettings((s) => s.page);
  const setPage = useSettings((s) => s.setPage);
  const view = useSettings((s) => s.view);
  const setView = useSettings((s) => s.setView);
  const running = useSim((s) => s.running);
  const toggle = useSim((s) => s.toggle);
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark">H₂T</span>
        <span className="brand-text">
          <b>FS COCKPIT DASH</b>
          <small>Hydrogen turbo · UI prototype · simulated data</small>
        </span>
      </div>
      <nav className="tabs">
        {TABS.map((t) => (
          <button key={t.id} className={t.id === page ? 'on' : ''} onClick={() => setPage(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>
      <div className="topbar-right">
        <Segmented
          size="sm"
          value={view}
          onChange={setView}
          options={[
            { value: 'wheel', label: 'WHEEL', title: 'Full steering wheel view (V)' },
            { value: 'screen', label: 'SCREEN', title: 'Dashboard screen only (V)' },
          ]}
        />
        <button className={'sim-pill' + (running ? ' on' : '')} onClick={toggle} title="Start / stop simulation (Space)">
          <i />
          {running ? 'SIM RUNNING' : 'SIM STOPPED'}
        </button>
      </div>
    </header>
  );
}

function Display({ page }: { page: ScreenPage }) {
  const view = useSettings((s) => s.view);
  return view === 'wheel' ? (
    <Scaler w={WHEEL_W} h={WHEEL_H}>
      <SteeringWheel page={page} />
    </Scaler>
  ) : (
    <Scaler w={SCREEN_W + 24} h={SCREEN_H + 24}>
      <div className="bare-screen">
        <Screen page={page} />
      </div>
    </Scaler>
  );
}

function luminance(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return 0.5;
  const n = parseInt(m[1], 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const x = c / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

export default function App() {
  useSimLoop();
  useKeyboard();
  const page = useSettings((s) => s.page);
  const colors = useSettings((s) => s.colors);
  const screenPage: ScreenPage = page === 'settings' ? 'driver' : page;
  // App chrome follows the theme accent, falling back when the primary is too dark/light for the dark UI.
  const accent = luminance(colors.primary) < 0.08 ? colors.accent : colors.primary;
  const style = {
    ...themeVars(colors),
    '--app-accent': accent,
    '--app-on-accent': luminance(accent) > 0.45 ? '#000' : '#fff',
  } as React.CSSProperties;
  return (
    <div className="app" style={style}>
      <TopBar />
      {page === 'settings' ? (
        <main className="settings-view">
          <SettingsPanel />
          <aside className="preview">
            <div className="preview-head">
              <span>LIVE PREVIEW</span>
              <small>Changes apply instantly</small>
            </div>
            <div className="preview-stage">
              <Display page={screenPage} />
            </div>
          </aside>
        </main>
      ) : (
        <main className="dash-view">
          <div className="stage">
            <Display page={screenPage} />
          </div>
          <ControlDock />
        </main>
      )}
    </div>
  );
}
