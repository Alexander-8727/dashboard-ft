import type { CSSProperties } from 'react';
import { useVis } from './hooks';
import { useSettings } from '../store/settings';
import { ShiftLeds } from './components/ShiftLeds';
import { RpmArc, RpmBar, RpmNumber } from './components/Rpm';
import { BoostBlock, DeltaBlock, Gear, H2Estimate, LapCounter, LapMeta, LapTimeBlock, Readout, SpeedBlock, StatusList } from './components/Blocks';
import { SafetyStrip, WarningBar } from './components/Alerts';
import type { ChannelKey } from '../config/channels';
import type { LayoutId, ParamKey } from '../types';

function useSizeVars(): CSSProperties {
  const s = useSettings((x) => x.sizes);
  return { '--s-gear': s.gear, '--s-speed': s.speed, '--s-rpm': s.rpm, '--s-lap': s.lap } as CSSProperties;
}

function EngineCells({ keys }: { keys: (ChannelKey & ParamKey)[] }) {
  const vis = useVis();
  const shown = keys.filter((k) => vis[k]);
  if (!shown.length) return null;
  return (
    <div className="engine-cells">
      {shown.map((k) => (
        <Readout key={k} k={k} variant="cell" />
      ))}
    </div>
  );
}

/* RACE — the primary driving layout. */
function RaceLayout() {
  const vis = useVis();
  const arc = useSettings((s) => s.rpmStyle) === 'arc';
  return (
    <div className="lay lay-race" style={useSizeVars()}>
      {vis.shiftLeds && <ShiftLeds variant="screen" />}
      {vis.rpm && !arc && <RpmBar />}
      <div className="main3">
        <div className="col col-left">
          {vis.speed && <SpeedBlock />}
          {vis.boost && <BoostBlock />}
          {vis.turbo && <Readout k="turboRpm" variant="cell" label="TURBO" />}
        </div>
        <div className="col-center">{arc && vis.rpm ? <RpmArc>{vis.gear && <Gear />}</RpmArc> : vis.gear && <Gear />}</div>
        <div className="col col-right">
          {vis.lapTime && <LapTimeBlock />}
          {vis.delta && <DeltaBlock />}
          {vis.bestLap && <LapMeta show={{ last: false, best: true, count: false }} />}
        </div>
      </div>
      <div className="foot">
        {vis.warnings ? (
          <WarningBar>
            <EngineCells keys={['coolant', 'oilPress', 'egt', 'oilTemp']} />
          </WarningBar>
        ) : (
          <EngineCells keys={['coolant', 'oilPress', 'egt', 'oilTemp']} />
        )}
        {vis.safety && <SafetyStrip />}
      </div>
    </div>
  );
}

/* MINIMAL — RPM, LEDs, gear, speed; critical warnings only. */
function MinimalLayout() {
  const vis = useVis();
  return (
    <div className="lay lay-minimal" style={useSizeVars()}>
      {vis.shiftLeds && <ShiftLeds variant="screen" />}
      {vis.rpm && <RpmBar showNumber={false} />}
      <div className="main3">
        <div className="col col-left">{vis.speed && <SpeedBlock />}</div>
        <div className="col-center">{vis.gear && <Gear />}</div>
        <div className="col col-right">{vis.rpm && <RpmNumber />}</div>
      </div>
      <div className="foot foot-min">{vis.warnings && <WarningBar criticalOnly />}</div>
    </div>
  );
}

/* ENDURANCE — long sessions: laps, delta, temperatures, H₂. */
function EnduranceLayout() {
  const vis = useVis();
  return (
    <div className="lay lay-endurance" style={useSizeVars()}>
      {vis.shiftLeds && <ShiftLeds variant="screen" />}
      {vis.rpm && <RpmBar />}
      <div className="main3">
        <div className="col col-left">
          {vis.speed && <SpeedBlock />}
          {vis.boost && <BoostBlock />}
          {vis.h2 && <H2Estimate />}
        </div>
        <div className="col-center end-center">
          {vis.gear && <Gear />}
          {vis.lapCount && <LapCounter />}
        </div>
        <div className="col col-right">
          {vis.lapTime && <LapTimeBlock />}
          {vis.delta && <DeltaBlock bar={false} />}
          {(vis.lastLap || vis.bestLap) && <LapMeta show={{ last: vis.lastLap, best: vis.bestLap, count: false }} />}
        </div>
      </div>
      <div className="foot">
        {vis.warnings ? (
          <WarningBar>
            <EngineCells keys={['coolant', 'oilTemp', 'oilPress', 'egt', 'iat']} />
          </WarningBar>
        ) : (
          <EngineCells keys={['coolant', 'oilTemp', 'oilPress', 'egt', 'iat']} />
        )}
      </div>
    </div>
  );
}

/* ENGINEERING — every channel plus link / data status. */
function EngineeringLayout() {
  const vis = useVis();
  const tiles: { key: ChannelKey; show: boolean }[] = [
    { key: 'boost', show: vis.boost },
    { key: 'turboRpm', show: vis.turbo },
    { key: 'coolant', show: vis.coolant },
    { key: 'oilTemp', show: vis.oilTemp },
    { key: 'oilPress', show: vis.oilPress },
    { key: 'egt', show: vis.egt },
    { key: 'iat', show: vis.iat },
    { key: 'h2Rate', show: vis.h2 },
    { key: 'throttle', show: true },
    { key: 'load', show: true },
  ];
  return (
    <div className="lay lay-eng" style={useSizeVars()}>
      {vis.shiftLeds && <ShiftLeds variant="mini" />}
      <div className="eng-top">
        {vis.gear && <Gear />}
        <div className="eng-topmid">
          {vis.rpm && <RpmBar />}
          <div className="eng-line">
            {vis.speed && <SpeedBlock />}
            {vis.lapTime && <LapTimeBlock />}
            {vis.delta && <DeltaBlock bar={false} />}
            {vis.lapCount && <LapCounter />}
          </div>
        </div>
      </div>
      <div className="eng-grid">
        {tiles
          .filter((t) => t.show)
          .map((t) => (
            <Readout key={t.key} k={t.key} variant="tile" bar />
          ))}
        {vis.h2 && <H2Estimate variant="tile" />}
      </div>
      <div className="foot">
        <WarningBar>
          <StatusList show={{ ecu: vis.ecu, sensors: vis.sensors, can: vis.can, vehicle: vis.vehicleStatus, validity: true }} />
        </WarningBar>
        {vis.safety && <SafetyStrip />}
      </div>
    </div>
  );
}

export function DriverLayout({ id }: { id: LayoutId }) {
  switch (id) {
    case 'minimal':
      return <MinimalLayout />;
    case 'endurance':
      return <EnduranceLayout />;
    case 'engineering':
      return <EngineeringLayout />;
    default:
      return <RaceLayout />;
  }
}
