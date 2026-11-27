import type { CSSProperties } from 'react';
import { useVis } from '../hooks/useDash';
import { useSettings } from '../store/settings';
import { ShiftLeds } from '../components/ShiftLeds';
import { RpmArc, RpmBar } from '../components/Rpm';
import {
  BoostBlock,
  DeltaBlock,
  Gear,
  H2Estimate,
  LapCounter,
  LapMeta,
  LapTimeBlock,
  Readout,
  SpeedBlock,
  StatusList,
} from '../components/Blocks';
import { SafetyStrip, WarningBar } from '../components/Alerts';
import type { ChannelKey } from '../config/channels';
import type { LayoutId, ParamKey } from '../types';

function useSizeVars(): CSSProperties {
  const s = useSettings((x) => x.sizes);
  return { '--s-gear': s.gear, '--s-speed': s.speed, '--s-rpm': s.rpm, '--s-lap': s.lap } as CSSProperties;
}

function EngineStrip({ keys }: { keys: (ChannelKey & ParamKey)[] }) {
  const vis = useVis();
  const shown = keys.filter((k) => vis[k]);
  if (!shown.length) return null;
  return (
    <div className="engine-strip">
      {shown.map((k) => (
        <Readout key={k} k={k} variant="cell" />
      ))}
    </div>
  );
}

/* ---------- RACE ---------- */
function RaceLayout() {
  const vis = useVis();
  const anyRight = vis.lapTime || vis.delta || vis.lastLap || vis.bestLap || vis.lapCount;
  return (
    <div className="lay lay-race" style={useSizeVars()}>
      {vis.shiftLeds && <ShiftLeds variant="screen" />}
      <div className="race-main">
        <div className="race-col race-left">
          {vis.speed && <SpeedBlock />}
          {vis.boost && <BoostBlock />}
          {vis.turbo && <Readout k="turboRpm" variant="row" label="TURBO" />}
        </div>
        <div className="race-center">
          {vis.rpm ? (
            <RpmArc>{vis.gear && <Gear />}</RpmArc>
          ) : (
            vis.gear && (
              <div className="gear-solo">
                <Gear />
              </div>
            )
          )}
        </div>
        <div className="race-col race-right">
          {vis.lapTime && <LapTimeBlock />}
          {vis.delta && <DeltaBlock />}
          {anyRight && <LapMeta show={{ last: vis.lastLap, best: vis.bestLap, count: vis.lapCount }} />}
        </div>
      </div>
      <EngineStrip keys={['coolant', 'oilTemp', 'oilPress', 'egt', 'iat']} />
      <div className="foot">
        {vis.warnings && <WarningBar />}
        {vis.safety && <SafetyStrip />}
      </div>
    </div>
  );
}

/* ---------- MINIMAL ---------- */
function MinimalLayout() {
  const vis = useVis();
  return (
    <div className="lay lay-minimal" style={useSizeVars()}>
      {vis.shiftLeds && <ShiftLeds variant="screen" />}
      {vis.rpm && <RpmBar segments={40} />}
      <div className="min-main">
        <div className="min-side">{vis.speed && <SpeedBlock />}</div>
        <div className="min-gear">{vis.gear && <Gear />}</div>
        <div className="min-side" />
      </div>
      <div className="foot">{vis.warnings && <WarningBar criticalOnly />}</div>
    </div>
  );
}

/* ---------- ENDURANCE ---------- */
function EnduranceLayout() {
  const vis = useVis();
  return (
    <div className="lay lay-endurance" style={useSizeVars()}>
      {vis.shiftLeds && <ShiftLeds variant="screen" />}
      {vis.rpm && <RpmBar segments={56} />}
      <div className="end-main">
        <div className="end-col">
          {vis.speed && <SpeedBlock compact />}
          {vis.boost && <BoostBlock />}
          {vis.h2 && <H2Estimate />}
        </div>
        <div className="end-center">
          {vis.gear && <Gear />}
          {vis.lapCount && <LapCounter />}
        </div>
        <div className="end-col">
          {vis.lapTime && <LapTimeBlock />}
          {vis.delta && <DeltaBlock big={false} />}
          {(vis.lastLap || vis.bestLap) && <LapMeta show={{ last: vis.lastLap, best: vis.bestLap, count: false }} />}
        </div>
      </div>
      <EngineStrip keys={['coolant', 'oilTemp', 'oilPress', 'egt', 'iat']} />
      <div className="foot">
        {vis.warnings && <WarningBar />}
        {vis.vehicleStatus && <StatusList show={{ ecu: false, sensors: false, can: false, vehicle: true }} />}
        {vis.safety && <SafetyStrip />}
      </div>
    </div>
  );
}

/* ---------- ENGINEERING ---------- */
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
    { key: 'latG', show: true },
  ];
  return (
    <div className="lay lay-eng" style={useSizeVars()}>
      {vis.shiftLeds && <ShiftLeds variant="screen" />}
      <div className="eng-top">
        {vis.gear && (
          <div className="eng-gear">
            <Gear />
          </div>
        )}
        <div className="eng-topmid">
          {vis.rpm && <RpmBar segments={60} />}
          <div className="eng-topline">
            {vis.speed && <SpeedBlock compact />}
            {vis.lapTime && <LapTimeBlock label="LAP" />}
            {vis.delta && <DeltaBlock big={false} />}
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
      <div className="eng-foot">
        <StatusList show={{ ecu: vis.ecu, sensors: vis.sensors, can: vis.can, vehicle: vis.vehicleStatus, validity: true }} />
        {vis.safety && <SafetyStrip />}
      </div>
      {vis.warnings && (
        <div className="foot">
          <WarningBar />
        </div>
      )}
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
