# Data layer

The dashboard is split into three layers so the visualization never depends on
where its data comes from.

```
 ┌─────────────────────┐   publish(DashFrame)   ┌──────────────────┐   read-only   ┌────────────────────┐
 │ Source adapter      │ ─────────────────────▶ │ data/telemetry   │ ────────────▶ │ dash/ (visualization)│
 │ sim/simSource.ts    │                        │ store + history  │               │ layouts, pages, LEDs │
 │ (future: CAN, log…) │                        └──────────────────┘               └────────────────────┘
 └─────────────────────┘
```

* `types.ts`: the `DashFrame` contract (signals, validity, lap timing, link status, asserted alerts, status indicators).
* `telemetry.ts`: the store every source publishes into. It also records history and session min/max.
* `../sim/simSource.ts`: the only adapter that exists today. It turns the simulation state into frames, including the effects of injected faults (`invalid` / `stale` validity).

`src/dash/**` must not import `src/sim/**` or `src/store/sim.ts`. A unit test enforces this (`src/__tests__/layering.test.ts`).

## Adding a real source later

The prototype does **not** talk to any hardware. Here is one way the
TTControl HY-TTC580-based vehicle environment *could* be connected later,
without touching the visualization:

1. The vehicle CAN bus feeds a gateway (a PC or embedded bridge) that decodes frames with the team's DBC / signal list.
2. The gateway streams decoded signals to the dashboard, for example as JSON over a WebSocket.
3. A new adapter, `src/data/sources/wsSource.ts`, maps each message into a `DashFrame` and calls `useTelemetry.getState().publish(frame)`:
   * fills `signals` in the units documented in `types.ts`;
   * sets `validity[channel] = 'stale'` when a signal times out and `'invalid'` when the ECU flags a sensor fault;
   * sets `link.can` / `link.ecu` from heartbeat and timeout monitoring;
   * leaves `timing` to a dashboard-side lap timer (beacon or GPS) or takes it from the logger.
4. Select the adapter at startup instead of `connectSimSource()` (see `src/app/App.tsx`).

The signal names, scaling, timeouts and the ECU's alert flags all need to come
from the team's actual ECU configuration. None of that is assumed here.
