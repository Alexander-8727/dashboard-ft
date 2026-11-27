import { useSim, OVERRIDES } from '../store/sim';
import { useSettings } from '../store/settings';
import { Btn, Segmented, Slider, Toggle } from '../settings/controls';
import { LAYOUTS } from '../config/params';
import { GEAR_TOP_KMH, MAX_GEAR } from '../sim/engine';
import { convertSpeed, SPEED_LABEL } from '../utils/units';

export function TransportButtons() {
  const running = useSim((s) => s.running);
  const start = useSim((s) => s.start);
  const stop = useSim((s) => s.stop);
  const reset = useSim((s) => s.reset);
  return (
    <div className="btn-row">
      <Btn variant="go" onClick={start} disabled={running} title="Start simulation (Space)">
        ▶ START
      </Btn>
      <Btn variant="danger" onClick={stop} disabled={!running} title="Stop simulation (Space)">
        ■ STOP
      </Btn>
      <Btn onClick={reset} title="Reset vehicle, laps and history (R)">
        ↺ RESET
      </Btn>
    </div>
  );
}

export function GearButtons() {
  const gear = useSim((s) => s.core.v.gear);
  const shift = useSim((s) => s.shift);
  const neutral = useSim((s) => s.neutral);
  return (
    <div className="btn-row">
      <Btn onClick={() => shift(-1)} disabled={gear === 0} title="Gear down (↓)">
        ▼ GEAR
      </Btn>
      <Btn onClick={neutral} disabled={gear === 0} title="Neutral (N)">
        N
      </Btn>
      <Btn onClick={() => shift(1)} disabled={gear === MAX_GEAR} title="Gear up (↑)">
        GEAR ▲
      </Btn>
    </div>
  );
}

export function ModeSwitch() {
  const mode = useSim((s) => s.mode);
  const setMode = useSim((s) => s.setMode);
  return (
    <Segmented
      value={mode}
      onChange={setMode}
      options={[
        { value: 'auto', label: 'AUTO DRIVER', title: 'Scripted driver laps the simulated track' },
        { value: 'manual', label: 'MANUAL', title: 'You control throttle, brake and gears' },
      ]}
    />
  );
}

export function PedalSliders() {
  const manual = useSim((s) => s.manual);
  const setManual = useSim((s) => s.setManual);
  return (
    <div className="pedals">
      <label>
        <span>THR</span>
        <Slider value={manual.throttle} min={0} max={1} step={0.01} onChange={(v) => setManual({ throttle: v })} format={(v) => `${Math.round(v * 100)}%`} />
      </label>
      <label>
        <span>BRK</span>
        <Slider value={manual.brake} min={0} max={1} step={0.01} onChange={(v) => setManual({ brake: v })} format={(v) => `${Math.round(v * 100)}%`} />
      </label>
    </div>
  );
}

export function SpeedSetter() {
  const speed = useSim((s) => s.core.v.speed);
  const gear = useSim((s) => s.core.v.gear);
  const setSpeed = useSim((s) => s.setSpeed);
  const unit = useSettings((s) => s.units.speed);
  const max = GEAR_TOP_KMH[gear || MAX_GEAR];
  return (
    <Slider
      value={Math.min(speed, max)}
      min={0}
      max={max}
      step={0.5}
      onChange={setSpeed}
      format={(v) => `${Math.round(convertSpeed(v, unit))} ${SPEED_LABEL[unit]}`}
    />
  );
}

export function Overrides() {
  const overrides = useSim((s) => s.overrides);
  const setOverride = useSim((s) => s.setOverride);
  const v = useSim((s) => s.core.v);
  return (
    <div className="overrides">
      {OVERRIDES.map((o) => {
        const on = overrides[o.key] != null;
        const val = overrides[o.key] ?? v[o.key];
        const dec = o.step < 0.1 ? 2 : o.step < 1 ? 1 : 0;
        return (
          <div key={o.key} className={'ovr' + (on ? ' on' : '')}>
            <Toggle checked={on} onChange={(c) => setOverride(o.key, c ? Number(v[o.key].toFixed(dec)) : undefined)} label={o.label} />
            <Slider
              value={val}
              min={o.min}
              max={o.max}
              step={o.step}
              disabled={!on}
              onChange={(x) => setOverride(o.key, x)}
              format={(x) => `${x.toFixed(dec)} ${o.unit}`}
            />
          </div>
        );
      })}
    </div>
  );
}

/** Bottom dock under the dashboard on DRIVER/ENGINE/TELEMETRY/LAP pages. */
export function ControlDock() {
  const mode = useSim((s) => s.mode);
  const layout = useSettings((s) => s.layout);
  const setLayout = useSettings((s) => s.setLayout);
  const page = useSettings((s) => s.page);
  const pit = useSim((s) => s.pit);
  const togglePit = useSim((s) => s.togglePit);
  const ackAll = useSim((s) => s.ackAll);
  return (
    <div className="dock">
      <div className="dock-group">
        <TransportButtons />
      </div>
      <div className="dock-group">
        <GearButtons />
      </div>
      <div className="dock-group">
        <ModeSwitch />
        {mode === 'manual' && <PedalSliders />}
      </div>
      <div className="dock-group">
        <Btn onClick={togglePit} active={pit} title="Pit speed limiter (K)">
          PIT
        </Btn>
        <Btn onClick={ackAll} title="Acknowledge warnings (A)">
          ACK
        </Btn>
      </div>
      {page === 'driver' && (
        <div className="dock-group">
          <Segmented size="sm" value={layout} onChange={setLayout} options={LAYOUTS.map((l) => ({ value: l.id, label: l.short, title: l.name }))} />
        </div>
      )}
    </div>
  );
}
