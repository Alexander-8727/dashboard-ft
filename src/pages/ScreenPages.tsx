import { useSim } from '../store/sim';
import { useSettings } from '../store/settings';
import { useChannel, useDisplay, useVis } from '../hooks/useDash';
import { ShiftLeds } from '../components/ShiftLeds';
import { Empty, H2Estimate, Kv, StatusList } from '../components/Blocks';
import { WarningBar } from '../components/Alerts';
import { LineChart, TrackMap } from '../components/Charts';
import { CHANNELS, formatChannel, type ChannelKey } from '../config/channels';
import { fmtDelta, fmtLap, fmtSector } from '../utils/format';
import { convertSpeed, SPEED_LABEL, convertTemp, TEMP_LABEL, convertBoost } from '../utils/units';
import { oilPressMin } from '../sim/warnings';
import { TRACK } from '../sim/track';
import type { ScreenPage } from '../types';

/** Compact driver essentials shown on every non-driver page. */
function MiniHeader({ title }: { title: string }) {
  const v = useDisplay();
  const units = useSettings((s) => s.units);
  const lapTime = useSim((s) => s.core.lap.time);
  const delta = useSim((s) => s.core.delta);
  const vis = useVis();
  return (
    <div className="mini-head">
      <span className="mh-title">{title}</span>
      {vis.shiftLeds && <ShiftLeds variant="screen" />}
      <span className="mh-gear">{v.gear === 0 ? 'N' : v.gear}</span>
      <span className="mh-kv">
        {Math.round(convertSpeed(v.speed, units.speed))}
        <small>{SPEED_LABEL[units.speed]}</small>
      </span>
      <span className="mh-kv">
        {Math.round(v.rpm / 100) * 100}
        <small>rpm</small>
      </span>
      <span className="mh-kv mono">{fmtLap(lapTime, 1)}</span>
      <span className={'mh-kv mono ' + (delta == null ? '' : delta < 0 ? 'faster' : 'slower')}>{fmtDelta(delta)}</span>
    </div>
  );
}

/* ---------------- ENGINE ---------------- */

function EngineTile({ k }: { k: ChannelKey }) {
  const ch = useChannel(k);
  const def = CHANNELS[k];
  const units = useSettings((s) => s.units);
  const maxRpm = useSettings((s) => s.rpm.max);
  const peak = useSim((s) => (k in s.peaks ? s.peaks[k as keyof typeof s.peaks] : null));
  const rpm = useDisplay().rpm;
  const p = Math.min(1, Math.max(0, (ch.value - def.min) / (def.max - def.min)));
  const mark = (x: number) => ((x - def.min) / (def.max - def.min)) * 100;
  const limit =
    k === 'oilPress'
      ? `MIN ${formatChannel('oilPress', oilPressMin(rpm, maxRpm), units).text} @ RPM`
      : def.warn != null
        ? `WARN ${formatChannel(k, def.warn, units).text} · CRIT ${formatChannel(k, def.crit!, units).text}`
        : '';
  return (
    <div className={`etile${ch.level !== 'normal' ? ' lvl-' + ch.level : ''}${ch.valid ? '' : ' invalid'}${ch.stale ? ' stale' : ''}`}>
      <div className="etile-head">
        <span className="ro-label">{def.label.toUpperCase()}</span>
        {ch.stale && <span className="ro-stale">STALE</span>}
      </div>
      <div className="ro-val">
        <span className="num">{ch.text}</span>
        <span className="unit">{ch.unit}</span>
      </div>
      <div className="ro-bar">
        {ch.valid && <span className="ro-bar-fill" style={{ width: `${p * 100}%` }} />}
        {def.warn != null && <i className="ro-mark warn" style={{ left: `${mark(def.warn)}%` }} />}
        {def.crit != null && <i className="ro-mark crit" style={{ left: `${mark(def.crit)}%` }} />}
        {k === 'oilPress' && <i className="ro-mark crit" style={{ left: `${mark(oilPressMin(rpm, maxRpm))}%` }} />}
      </div>
      <div className="etile-foot">
        <span>{limit}</span>
        <span>
          {peak ? `${formatChannel(k, peak.min, units).text} / ${formatChannel(k, peak.max, units).text}` : '-- / --'}
          <small> MIN/MAX</small>
        </span>
      </div>
    </div>
  );
}

function EnginePage() {
  const vis = useVis();
  const keys: ChannelKey[] = (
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
        {vis.warnings && <WarningBar />}
        <StatusList show={{ ecu: vis.ecu, sensors: vis.sensors, can: vis.can, vehicle: false }} />
      </div>
    </div>
  );
}

/* ---------------- TELEMETRY ---------------- */

function TelemetryPage() {
  const h = useSim((s) => s.history);
  const dist = useSim((s) => s.core.lap.dist);
  const v = useDisplay();
  const units = useSettings((s) => s.units);
  const maxRpm = useSettings((s) => s.rpm.max);
  const c = useSettings((s) => s.colors);
  const faults = useSim((s) => s.faults);
  const ecuOk = faults.ecu === 'none';
  const spd = h.speed.map((x) => convertSpeed(x, units.speed));
  const temp = (a: number[]) => a.map((x) => convertTemp(x, units.temp));
  const fmt = (k: ChannelKey) => {
    const f = formatChannel(k, v[k], units);
    return ecuOk || !CHANNELS[k].ecu ? `${f.text} ${f.unit}` : '---';
  };
  return (
    <div className="page page-tele">
      <MiniHeader title="TELEMETRY" />
      <div className="tele-body">
        <div className="tele-charts">
          <LineChart title="ENGINE SPEED" value={fmt('rpm')} series={[{ data: h.rpm, color: c.primary }]} min={0} max={maxRpm} h={62} />
          <LineChart
            title={`SPEED`}
            value={fmt('speed')}
            series={[{ data: spd, color: c.accent }]}
            min={0}
            max={convertSpeed(140, units.speed)}
            h={62}
          />
          <LineChart
            title="BOOST"
            value={fmt('boost')}
            series={[{ data: ecuOk ? h.boost.map((x) => convertBoost(x, units.boost)) : [], color: c.ledLow }]}
            min={convertBoost(-0.6, units.boost)}
            max={convertBoost(1.8, units.boost)}
            guides={[{ y: 0, cls: 'zero' }]}
            h={62}
          />
          <LineChart
            title="THROTTLE / BRAKE"
            value={`${Math.round(v.throttle * 100)} / ${Math.round(v.brake * 100)} %`}
            series={[
              { data: h.throttle, color: c.ledLow },
              { data: h.brake, color: c.critical },
            ]}
            min={0}
            max={1}
            h={62}
          />
          <LineChart
            title={`TEMPS ${TEMP_LABEL[units.temp]} · CLT / OIL`}
            value={`${fmt('coolant')} · ${fmt('oilTemp')}`}
            series={
              ecuOk
                ? [
                    { data: temp(h.coolant), color: c.accent },
                    { data: temp(h.oilTemp), color: c.warning },
                  ]
                : []
            }
            min={convertTemp(60, units.temp)}
            max={convertTemp(140, units.temp)}
            h={62}
          />
        </div>
        <div className="tele-side">
          <div className="tele-map">
            <TrackMap dist={dist} size={250} />
            <div className="tele-map-meta">
              <Kv k="DIST" v={`${Math.floor(dist)} m`} />
              <Kv k="G LAT" v={v.latG.toFixed(2)} />
              <Kv k="G LON" v={v.longG.toFixed(2)} />
            </div>
          </div>
          <div className="tele-egt">
            <LineChart
              title={`EGT ${TEMP_LABEL[units.temp]}`}
              value={fmt('egt')}
              series={[{ data: ecuOk ? temp(h.egt) : [], color: c.critical }]}
              min={convertTemp(200, units.temp)}
              max={convertTemp(1000, units.temp)}
              guides={[{ y: convertTemp(880, units.temp), cls: 'warn' }]}
              w={250}
              h={52}
            />
          </div>
          <div className="sim-note">SIMULATED SENSOR DATA · NOT VEHICLE TELEMETRY</div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- LAP DATA ---------------- */

function LapDataPage() {
  const laps = useSim((s) => s.core.laps);
  const best = useSim((s) => s.core.bestTime);
  const bestSectors = useSim((s) => s.core.bestSectors);
  const lap = useSim((s) => s.core.lap);
  const delta = useSim((s) => s.core.delta);
  const shown = laps.slice(-9).reverse();
  const avg = laps.length ? laps.reduce((a, l) => a + l.time, 0) / laps.length : null;
  const theo = bestSectors.every((x) => x != null) ? (bestSectors as number[]).reduce((a, b) => a + b, 0) : null;
  const maxT = Math.max(...laps.slice(-12).map((l) => l.time), 1);
  const minT = Math.min(...laps.slice(-12).map((l) => l.time), maxT);
  const progress = lap.dist / TRACK.length;
  return (
    <div className="page page-laps">
      <MiniHeader title="LAP DATA" />
      <div className="laps-body">
        <div className="laps-table-wrap">
          {laps.length === 0 ? (
            <Empty>
              No completed laps yet.
              <br />
              Start the simulation to record lap times.
            </Empty>
          ) : (
            <table className="laps-table">
              <thead>
                <tr>
                  <th>LAP</th>
                  <th>TIME</th>
                  <th>S1</th>
                  <th>S2</th>
                  <th>S3</th>
                  <th>Δ BEST</th>
                  <th>H₂ g</th>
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
                    <td className={l.time === best ? '' : 'slower'}>{l.time === best ? 'BEST' : fmtDelta(l.time - (best ?? l.time), 3)}</td>
                    <td>{l.h2Used.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="laps-side">
          <Kv k="BEST" v={fmtLap(best)} cls="best" />
          <Kv k="LAST" v={fmtLap(laps.length ? laps[laps.length - 1].time : null)} />
          <Kv k="AVERAGE" v={fmtLap(avg)} />
          <Kv k="THEORETICAL" v={fmtLap(theo)} />
          <Kv k="LAPS" v={laps.length} />
          <div className="lap-progress">
            <div className="blk-label">
              LAP {laps.length + 1} · {fmtLap(lap.time, 1)} · <span className={delta == null ? '' : delta < 0 ? 'faster' : 'slower'}>{fmtDelta(delta)}</span>
            </div>
            <div className="lp-track">
              <span className="lp-fill" style={{ width: `${progress * 100}%` }} />
              <i style={{ left: `${(TRACK.sectors[0] / TRACK.length) * 100}%` }} />
              <i style={{ left: `${(TRACK.sectors[1] / TRACK.length) * 100}%` }} />
            </div>
            <div className="lp-sectors">
              {[0, 1, 2].map((i) => (
                <span key={i} className={lap.sectors[i] != null ? 'done' : lap.sectors.length === i ? 'cur' : ''}>
                  S{i + 1} {lap.sectors[i] != null ? fmtSector(lap.sectors[i]) : ''}
                </span>
              ))}
            </div>
          </div>
          <div className="lap-bars">
            {laps.slice(-12).map((l) => (
              <span
                key={l.n}
                className={l.time === best ? 'best' : ''}
                style={{ height: `${30 + (1 - (l.time - minT) / Math.max(0.001, maxT - minT)) * 70}%` }}
                title={`Lap ${l.n}: ${fmtLap(l.time)}`}
              />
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

