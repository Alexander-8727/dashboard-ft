import { useTelemetry } from '../data/telemetry';
import { useSettings } from '../store/settings';
import { useChannel, useFrame, useSignals, useTiming, useVis } from './hooks';
import { ShiftLeds } from './components/ShiftLeds';
import { Empty, H2Estimate, Kv, StatusList } from './components/Blocks';
import { WarningBar } from './components/Alerts';
import { LineChart, TrackMap } from './components/Charts';
import { CHANNELS, formatChannel, type ChannelKey } from '../config/channels';
import { fmtDelta, fmtLap, fmtSector } from '../utils/format';
import { convertSpeed, SPEED_LABEL, convertBoost } from '../utils/units';
import { oilPressMin } from './warnings';
import { TRACK } from '../config/track';
import type { ScreenPage } from '../types';

/** Driver essentials kept visible on every non-driver page. */
function MiniHeader({ title }: { title: string }) {
  const s = useSignals();
  const units = useSettings((x) => x.units);
  const t = useTiming();
  const vis = useVis();
  return (
    <div className="mini-head">
      <span className="mh-gear">{s.gear === 0 ? 'N' : s.gear}</span>
      <div className="mh-mid">
        <div className="mh-top">
          <span className="mh-title">{title}</span>
          <span className="mh-kv">
            {Math.round(convertSpeed(s.speed, units.speed))}
            <small>{SPEED_LABEL[units.speed]}</small>
          </span>
          <span className="mh-kv">
            {Math.round(s.rpm / 100) * 100}
            <small>rpm</small>
          </span>
          <span className="mh-kv">{fmtLap(t.lapTime, 1)}</span>
          <span className={'mh-kv ' + (t.delta == null ? '' : t.delta < 0 ? 'faster' : 'slower')}>{fmtDelta(t.delta)}</span>
        </div>
        {vis.shiftLeds && <ShiftLeds variant="mini" />}
      </div>
    </div>
  );
}

/* ---------------- ENGINE ---------------- */

function EngineTile({ k }: { k: ChannelKey }) {
  const ch = useChannel(k);
  const def = CHANNELS[k];
  const units = useSettings((s) => s.units);
  const maxRpm = useSettings((s) => s.rpm.max);
  const peak = useTelemetry((s) => (k in s.peaks ? s.peaks[k as keyof typeof s.peaks] : null));
  const rpm = useFrame((f) => f.signals.rpm);
  const p = Math.min(1, Math.max(0, (ch.value - def.min) / (def.max - def.min)));
  const mark = (x: number) => ((x - def.min) / (def.max - def.min)) * 100;
  return (
    <div className={`ro etile${ch.level !== 'normal' ? ' lvl-' + ch.level : ''}${ch.valid ? '' : ' invalid'}${ch.stale ? ' stale' : ''}`}>
      <span className="ro-label">{def.short}</span>
      <span className="ro-val">
        <span className="num">{ch.text}</span>
        <span className="unit">{ch.unit}</span>
      </span>
      <span className="ro-bar">
        {ch.valid && <span className="ro-bar-fill" style={{ width: `${p * 100}%` }} />}
        {def.warn != null && <i className="ro-mark warn" style={{ left: `${mark(def.warn)}%` }} />}
        {def.crit != null && <i className="ro-mark crit" style={{ left: `${mark(def.crit)}%` }} />}
        {k === 'oilPress' && <i className="ro-mark crit" style={{ left: `${mark(oilPressMin(rpm, maxRpm))}%` }} />}
      </span>
      <span className="etile-peak">
        {peak ? `${formatChannel(k, peak.min, units).text} – ${formatChannel(k, peak.max, units).text}` : '– – –'}
      </span>
    </div>
  );
}

function EnginePage() {
  const vis = useVis();
  const keys = (
    [
      ['coolant', vis.coolant],
      ['oilTemp', vis.oilTemp],
      ['oilPress', vis.oilPress],
      ['egt', vis.egt],
      ['iat', vis.iat],
      ['boost', vis.boost],
      ['turboRpm', vis.turbo],
      ['load', true],
    ] as [ChannelKey, boolean][]
  )
    .filter(([, s]) => s)
    .map(([k]) => k);
  return (
    <div className="page page-engine">
      <MiniHeader title="ENGINE" />
      <div className="engine-grid">
        {keys.map((k) => (
          <EngineTile key={k} k={k} />
        ))}
        {vis.h2 && <H2Estimate variant="tile" />}
      </div>
      <div className="foot">
        <WarningBar>
          <StatusList show={{ ecu: vis.ecu, sensors: vis.sensors, can: vis.can, vehicle: false, validity: true }} />
          <span className="peak-note">TILE RANGE = SESSION MIN–MAX</span>
        </WarningBar>
      </div>
    </div>
  );
}

/* ---------------- TELEMETRY ---------------- */

function TelemetryPage() {
  const h = useTelemetry((s) => s.history);
  const dist = useFrame((f) => f.timing.lapDist);
  const s = useSignals();
  const validity = useFrame((f) => f.validity);
  const simulated = useFrame((f) => f.link.simulated);
  const units = useSettings((x) => x.units);
  const maxRpm = useSettings((x) => x.rpm.max);
  const c = useSettings((x) => x.colors);
  const boostOk = (validity.boost ?? 'ok') !== 'invalid';
  const fmt = (k: ChannelKey) => {
    if ((validity[k] ?? 'ok') === 'invalid') return '---';
    const f = formatChannel(k, s[k], units);
    return `${f.text} ${f.unit}`;
  };
  return (
    <div className="page page-tele">
      <MiniHeader title="TELEMETRY" />
      <div className="tele-body">
        <div className="tele-charts">
          <LineChart title="RPM" value={fmt('rpm')} series={[{ data: h.rpm, color: c.primary }]} min={0} max={maxRpm} h={34} />
          <LineChart title="SPEED" value={fmt('speed')} series={[{ data: h.speed.map((x) => convertSpeed(x, units.speed)), color: c.accent }]} min={0} max={convertSpeed(140, units.speed)} h={34} />
          <LineChart
            title="BOOST"
            value={fmt('boost')}
            series={[{ data: boostOk ? h.boost.map((x) => convertBoost(x, units.boost)) : [], color: c.ledLow }]}
            min={convertBoost(-0.6, units.boost)}
            max={convertBoost(1.8, units.boost)}
            guides={[{ y: 0, cls: 'zero' }]}
            h={34}
          />
          <LineChart
            title="THR / BRK"
            value={`${Math.round(s.throttle * 100)} / ${Math.round(s.brake * 100)} %`}
            series={[
              { data: h.throttle, color: c.ledLow },
              { data: h.brake, color: c.critical },
            ]}
            min={0}
            max={1}
            h={34}
          />
        </div>
        <div className="tele-side">
          <TrackMap dist={dist} size={200} />
          <div className="tele-g">
            <Kv k="G LAT" v={s.latG.toFixed(2)} />
            <Kv k="G LON" v={s.longG.toFixed(2)} />
          </div>
          {simulated && <div className="sim-note">SIMULATED DATA</div>}
        </div>
      </div>
    </div>
  );
}

/* ---------------- LAP DATA ---------------- */

function LapDataPage() {
  const t = useTiming();
  const { laps, bestTime: best, bestSectors } = t;
  const shown = laps.slice(-5).reverse();
  const avg = laps.length ? laps.reduce((a, l) => a + l.time, 0) / laps.length : null;
  const theo = bestSectors.every((x) => x != null) ? (bestSectors as number[]).reduce((a, b) => a + b, 0) : null;
  const progress = t.lapDist / TRACK.length;
  return (
    <div className="page page-laps">
      <MiniHeader title="LAPS" />
      <div className="laps-body">
        <div className="laps-table-wrap">
          {laps.length === 0 ? (
            <Empty>No completed laps yet</Empty>
          ) : (
            <table className="laps-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>TIME</th>
                  <th>S1</th>
                  <th>S2</th>
                  <th>S3</th>
                  <th>Δ</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((l) => (
                  <tr key={l.n} className={l.time === best ? 'is-best' : ''}>
                    <td>{l.n}</td>
                    <td className="t">{fmtLap(l.time)}</td>
                    {l.sectors.map((s, i) => (
                      <td key={i} className={s === bestSectors[i] ? 'pb' : ''}>
                        {fmtSector(s)}
                      </td>
                    ))}
                    <td className={l.time === best ? 'pb' : 'slower'}>{l.time === best ? 'BEST' : fmtDelta(l.time - (best ?? l.time), 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="laps-side">
          <Kv k="BEST" v={fmtLap(best)} cls="best" />
          <Kv k="AVG" v={fmtLap(avg)} />
          <Kv k="THEO" v={fmtLap(theo)} />
          <div className="lp-track">
            <span className="lp-fill" style={{ width: `${progress * 100}%` }} />
            <i style={{ left: `${(TRACK.sectors[0] / TRACK.length) * 100}%` }} />
            <i style={{ left: `${(TRACK.sectors[1] / TRACK.length) * 100}%` }} />
          </div>
          <div className="lp-sectors">
            {[0, 1, 2].map((i) => (
              <span key={i} className={t.sectors[i] != null ? 'done' : t.sectors.length === i ? 'cur' : ''}>
                S{i + 1}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ScreenPageView({ page }: { page: ScreenPage }) {
  switch (page) {
    case 'engine':
      return <EnginePage />;
    case 'telemetry':
      return <TelemetryPage />;
    case 'laps':
      return <LapDataPage />;
    default:
      return null;
  }
}
