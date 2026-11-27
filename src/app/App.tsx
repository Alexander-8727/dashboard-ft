import { useEffect, useState } from 'react';
import { useSettings } from '../store/settings';
import { useSim } from '../store/sim';
import { useSimLoop } from '../hooks/useSimLoop';
import { useKeyboard } from '../hooks/useKeyboard';
import { connectSimSource } from '../sim/simSource';
import { Scaler } from '../components/Scaler';
import { Screen, themeVars, useScreenSize } from '../dash/Screen';
import { PhotoPreview } from '../preview/PhotoPreview';
import { Schematic } from '../preview/Schematic';
import { usePhoto } from '../preview/photo';
import { PhotoButton } from '../preview/PhotoButton';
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
            { value: 'screen', label: 'SCREEN', title: 'Dashboard screen preview (V)' },
            { value: 'wheel', label: 'ON WHEEL', title: 'Steering wheel preview (V)' },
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

function WheelStage({ page }: { page: ScreenPage }) {
  const photo = usePhoto();
  const [source, setSource] = useState<'photo' | 'schematic'>('photo');
  const [calibrating, setCalibrating] = useState(false);
  const loadFile = usePhoto((s) => s.loadFile);
  const usePhotoView = source === 'photo' && !!photo.src;
  return (
    <div
      className="wheel-stage"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const f = e.dataTransfer.files?.[0];
        if (f) loadFile(f);
      }}
    >
      <div className="stage-bar">
        <Segmented
          size="sm"
          value={usePhotoView ? 'photo' : 'schematic'}
          onChange={(v) => {
            setSource(v);
            if (v === 'schematic') setCalibrating(false);
          }}
          options={[
            { value: 'photo', label: 'PHOTO', title: photo.src ? 'Photo overlay' : 'Load a photo first' },
            { value: 'schematic', label: 'SCHEMATIC', title: 'To-scale mounting schematic' },
          ]}
        />
        {usePhotoView && (
          <button className={'btn btn-ghost' + (calibrating ? ' active' : '')} onClick={() => setCalibrating(!calibrating)}>
            {calibrating ? '✓ Done calibrating' : '⌖ Calibrate opening'}
          </button>
        )}
        <PhotoButton label={photo.src ? 'Replace photo…' : 'Load wheel photo…'} />
        <span className="stage-caption">
          {usePhotoView
            ? calibrating
              ? 'Drag TL / TR / BR / BL onto the corners of the display opening'
              : 'PHOTO OVERLAY · APPROXIMATE, NOT CAD-ACCURATE'
            : 'SCHEMATIC · TO SCALE FROM CONFIGURED mm · NOT THE WHEEL SHAPE'}
        </span>
      </div>
      {photo.status && <div className="stage-status">{photo.status}</div>}
      <div className="stage-body">
        {usePhotoView ? (
          <PhotoPreview page={page} calibrating={calibrating} />
        ) : (
          <>
            <Schematic page={page} />
            {!photo.src && source === 'photo' && <div className="stage-hint">No wheel photo loaded — drop a JPG/PNG here or use “Load wheel photo…”</div>}
          </>
        )}
      </div>
    </div>
  );
}

function Display({ page }: { page: ScreenPage }) {
  const view = useSettings((s) => s.view);
  const guides = useSettings((s) => s.display.guides);
  const { w, h } = useScreenSize();
  if (view === 'wheel') return <WheelStage page={page} />;
  return (
    <Scaler w={w + 24} h={h + 24}>
      <div className="bare-screen">
        <Screen page={page} guides={guides} />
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
  // Data source: the built-in simulation. A hardware adapter would be connected here instead.
  useEffect(() => connectSimSource(), []);
  useEffect(() => usePhoto.getState().init(), []);
  const page = useSettings((s) => s.page);
  const colors = useSettings((s) => s.colors);
  const screenPage: ScreenPage = page === 'settings' ? 'driver' : page;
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
