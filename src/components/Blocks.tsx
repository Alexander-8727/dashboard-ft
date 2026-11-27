import type { ReactNode } from 'react';
import { useSim } from '../store/sim';
import { useSettings } from '../store/settings';
import { useChannel, useDisplay, useSystemStatus, type SysStatus } from '../hooks/useDash';
import { CHANNELS, type ChannelKey } from '../config/channels';
import { fmtDelta, fmtLap } from '../utils/format';
import { H2_CAPACITY_KG, MAX_BOOST, MIN_BOOST } from '../sim/engine';
import { convertBoost, convertSpeed, SPEED_LABEL, BOOST_LABEL } from '../utils/units';
import { TONE_VAR } from '../config/safety';

const levelClass = (l: string) => (l === 'normal' ? '' : ` lvl-${l}`);

export function Gear() {
  const gear = useSim((s) => s.core.v.gear);
  const rpm = useSim((s) => s.core.v.rpm);
  const shiftRpm = useSettings((s) => s.shift.shiftRpm);
  const cut = useSim((s) => s.core.v.cut > 0);
  return (
    <div className={'gear' + (rpm >= shiftRpm && gear > 0 ? ' shift-now' : '') + (cut ? ' cutting' : '')}>
      {gear === 0 ? 'N' : gear}
    </div>
  );
}

export function SpeedBlock({ compact }: { compact?: boolean }) {
  const speed = useSim((s) => s.core.v.speed);
  const unit = useSettings((s) => s.units.speed);
  const pit = useSim((s) => s.pit);
  return (
    <div className={'speed' + (compact ? ' compact' : '')}>
      <span className="speed-num">{Math.round(convertSpeed(speed, unit))}</span>
      <span className="speed-unit">
        {SPEED_LABEL[unit]}
        {pit && <b className="pit-tag">PIT</b>}
      </span>
    </div>
  );
}

/** Vertical/horizontal boost bar with numeric value. */
export function BoostBlock({ orientation = 'h' }: { orientation?: 'h' | 'v' }) {
  const ch = useChannel('boost');
  const unit = useSettings((s) => s.units.boost);
  const lo = MIN_BOOST, hi = MAX_BOOST + 0.3;
  const p = Math.min(1, Math.max(0, (ch.value - lo) / (hi - lo)));
  const zero = (0 - lo) / (hi - lo);
  const target = (MAX_BOOST - lo) / (hi - lo);
  return (
    <div className={`boost boost-${orientation}${ch.stale ? ' stale' : ''}`}>
      <div className="blk-label">BOOST</div>
      <div className="boost-val">
        <span className="num">{ch.text}</span>
        <span className="unit">{BOOST_LABEL[unit]}</span>
      </div>
      <div className="boost-track">
        {ch.valid && (
          <div
            className={'boost-fill' + (ch.value < 0 ? ' neg' : '')}
            style={
              orientation === 'h'
                ? { left: `${Math.min(p, zero) * 100}%`, width: `${Math.abs(p - zero) * 100}%` }
                : { bottom: `${Math.min(p, zero) * 100}%`, height: `${Math.abs(p - zero) * 100}%` }
            }
          />
        )}
        <i className="boost-zero" style={orientation === 'h' ? { left: `${zero * 100}%` } : { bottom: `${zero * 100}%` }} />
        <i className="boost-target" style={orientation === 'h' ? { left: `${target * 100}%` } : { bottom: `${target * 100}%` }} />
      </div>
      <div className="boost-scale">
        <span>{convertBoost(lo, unit).toFixed(unit === 'kpa' ? 0 : 1)}</span>
        <span>0</span>
        <span>{convertBoost(hi, unit).toFixed(unit === 'kpa' ? 0 : 1)}</span>
      </div>
    </div>
  );
}

export function LapTimeBlock({ label = 'LAP TIME' }: { label?: string }) {
  const t = useSim((s) => s.core.lap.time);
  const running = useSim((s) => s.running);
  return (
    <div className="laptime">
      <div className="blk-label">{label}</div>
      <div className="laptime-num">{running || t > 0 ? fmtLap(t, 1) : fmtLap(null, 1)}</div>
    </div>
  );
}

export function DeltaBlock({ big = true }: { big?: boolean }) {
  const d = useSim((s) => s.core.delta);
  const cls = d == null ? '' : d < 0 ? ' faster' : ' slower';
  const p = d == null ? 0 : Math.max(-1, Math.min(1, d / 2));
  return (
    <div className={'delta' + cls + (big ? ' big' : '')}>
      <div className="blk-label">DELTA · BEST</div>
      <div className="delta-num">{fmtDelta(d)}</div>
      <div className="delta-bar">
        <i className="delta-mid" />
        {d != null && (
          <span className="delta-fill" style={p < 0 ? { right: '50%', width: `${-p * 50}%` } : { left: '50%', width: `${p * 50}%` }} />
        )}
      </div>
    </div>
  );
}

export function LapMeta({ show }: { show: { last: boolean; best: boolean; count: boolean } }) {
  const laps = useSim((s) => s.core.laps);
  const best = useSim((s) => s.core.bestTime);
  const last = laps.length ? laps[laps.length - 1].time : null;
  return (
    <div className="lapmeta">
      {show.last && <Kv k="LAST" v={fmtLap(last)} cls={last != null && last === best ? 'best' : ''} />}
      {show.best && <Kv k="BEST" v={fmtLap(best)} cls="best" />}
      {show.count && <Kv k="LAP" v={String(laps.length + 1).padStart(2, '0')} />}
    </div>
  );
}

export function LapCounter() {
  const n = useSim((s) => s.core.laps.length);
  return (
    <div className="lapcount">
      <div className="blk-label">LAP</div>
      <div className="lapcount-num">{String(n + 1).padStart(2, '0')}</div>
    </div>
  );
}

export function Kv({ k, v, cls = '' }: { k: string; v: ReactNode; cls?: string }) {
  return (
    <div className={'kv ' + cls}>
      <span className="kv-k">{k}</span>
      <span className="kv-v">{v}</span>
    </div>
  );
}

/** Generic channel readout. */
export function Readout({
  k,
  variant = 'cell',
  label,
  bar,
}: {
  k: ChannelKey;
  variant?: 'cell' | 'tile' | 'row';
  label?: string;
  bar?: boolean;
}) {
  const ch = useChannel(k);
  const def = CHANNELS[k];
  const maxRpm = useSettings((s) => s.rpm.max);
  const max = k === 'rpm' ? maxRpm : def.max;
  const p = Math.min(1, Math.max(0, (ch.value - def.min) / (max - def.min)));
  const mark = (x?: number) => (x == null ? null : ((x - def.min) / (max - def.min)) * 100);
  return (
    <div
      className={`ro ro-${variant}${levelClass(ch.level)}${ch.valid ? '' : ' invalid'}${ch.stale ? ' stale' : ''}`}
      title={def.label}
    >
      <span className="ro-label">{label ?? def.short}</span>
      <span className="ro-val">
        <span className="num">{ch.text}</span>
        <span className="unit">{ch.unit}</span>
      </span>
      {bar && (
        <span className="ro-bar">
          {ch.valid && <span className="ro-bar-fill" style={{ width: `${p * 100}%` }} />}
          {def.warn != null && <i className="ro-mark warn" style={{ left: `${mark(def.warn)}%` }} />}
          {def.crit != null && <i className="ro-mark crit" style={{ left: `${mark(def.crit)}%` }} />}
        </span>
      )}
      {ch.stale && <span className="ro-stale">STALE</span>}
    </div>
  );
}

export function H2Estimate({ variant = 'cell' }: { variant?: 'cell' | 'tile' }) {
  const mass = useChannel('h2Mass');
  const rate = useChannel('h2Rate');
  const laps = useSim((s) => s.core.laps);
  const v = useDisplay();
  const recent = laps.slice(-3);
  const perLap = recent.length ? recent.reduce((a, l) => a + l.h2Used, 0) / recent.length : null;
  const lapsLeft = perLap && perLap > 0 ? Math.floor((v.h2Mass * 1000) / perLap) : null;
  const pct = v.h2Mass / H2_CAPACITY_KG;
  const level = pct < 0.1 ? ' lvl-critical' : pct < 0.2 ? ' lvl-warning' : '';
  return (
    <div className={`h2 h2-${variant}${level}${mass.valid ? '' : ' invalid'}`}>
      <span className="ro-label">
        H₂ EST <em className="sim-tag">SIM</em>
      </span>
      <span className="ro-val">
        <span className="num">{mass.text}</span>
        <span className="unit">%</span>
      </span>
      <span className="ro-bar">{mass.valid && <span className="ro-bar-fill" style={{ width: `${pct * 100}%` }} />}</span>
      <span className="h2-sub">
        {rate.text} g/s · {mass.valid && lapsLeft != null ? `~${lapsLeft} laps` : '-- laps'}
      </span>
    </div>
  );
}

function StatusCell({ k, s }: { k: string; s: SysStatus }) {
  return (
    <div className={`st st-${s.tone}`}>
      <span className="st-k">{k}</span>
      <span className="st-v" style={{ color: TONE_VAR[s.tone] }}>
        {s.text}
      </span>
    </div>
  );
}

export function StatusList({ show }: { show: { ecu: boolean; sensors: boolean; can: boolean; vehicle: boolean; validity?: boolean } }) {
  const st = useSystemStatus();
  return (
    <div className="status-list">
      {show.vehicle && <StatusCell k="VEHICLE" s={st.vehicle} />}
      {show.ecu && <StatusCell k="ECU" s={st.ecu} />}
      {show.sensors && <StatusCell k="SENSORS" s={st.sensors} />}
      {show.can && <StatusCell k="CAN" s={st.can} />}
      {show.validity && <StatusCell k="DATA" s={st.validity} />}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}
