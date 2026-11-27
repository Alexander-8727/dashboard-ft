# H₂T FS Cockpit Dash

Interactive cockpit dashboard prototype for a **Formula Student hydrogen (H₂) combustion car with a turbocharger**.
It is a team demonstration and UI prototyping tool. **It is not a vehicle control or safety system.** All data is simulated.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm test           # unit tests (units, LEDs, simulation)
```

No backend. Settings persist in the browser's `localStorage`.

## What's in it

| Area | Details |
| --- | --- |
| **Layouts** | RACE (default), MINIMAL, ENDURANCE, ENGINEERING. Switch instantly from the dock, the wheel `DISP` button, Settings, or `L`. |
| **Pages** | DRIVER · ENGINE · TELEMETRY · LAP DATA · SETTINGS. The wheel `PAGE` button / `P` cycles the on-screen pages. |
| **Views** | Full steering wheel (LEDs, buttons, rotaries, paddles) or screen only (`V`). |
| **Simulation** | START / STOP / RESET. *Auto driver* laps a fictional 1 km circuit; *Manual* gives you throttle/brake sliders (or hold `W`/`S`), gear up/down/N, and a direct speed setter. Manual overrides are available for coolant, oil temp, oil pressure, EGT, IAT, boost, and H₂ remaining. |
| **Shift LEDs** | Progressive / converge / stage modes, 6–20 LEDs, configurable start RPM and shift point, flash on/off and rate. The auto driver shifts at your shift point. |
| **Themes** | Formula Red, Racing Green, Electric Blue, Amber Motorsport, White Minimal, Neon Racing. Every colour, including the four LED colours, is editable; editing one switches to a *custom* theme. |
| **Units** | km/h·mph, bar·kPa·psi (boost), °C·°F, bar·psi (oil). Exact factors: 1 mi = 1.609344 km, 1 psi = 6.894757293168 kPa. |
| **Warnings** | High coolant, low oil pressure (RPM-dependent minimum), high EGT, ECU comm error, IAT sensor failure, CAN timeout, generic. The value-based ones fire automatically; any of them can be forced to WARN/CRIT. States: normal / warning / critical. `ACK` collapses banners into chips. A critical warning flashes the screen border. |
| **Safety area** | Separate, dashed, labelled **SIM DEMO** block: H₂SMD, AMS, IMD, TS, R2D, plus custom indicators. Each has its own states; nothing collapses into a single "OK". |

### Fault behaviour (demo)
* **ECU comm error**: engine channels show `---`, data validity is `INVALID`.
* **CAN timeout**: engine channels freeze and are marked `STALE`.
* **Sensor failure**: the IAT channel goes invalid.

## Keyboard

`Space` start/stop · `↑`/`↓` gear · `N` neutral · `W`/`S` throttle/brake (manual, hold) · `L` layout · `P` page · `T` theme · `A` acknowledge · `K` pit limiter · `V` view · `R` reset

## Architecture

```
src/
  sim/        pure simulation: track model, vehicle step, lap timing, warnings, LED logic
  store/      zustand stores: settings (persisted) and sim state (+ persisted safety indicators)
  hooks/      rAF sim loop, keyboard, display hooks (units, validity, warning levels)
  config/     themes, parameters, channels, safety indicator definitions
  components/ reusable dash widgets (LEDs, RPM arc/bar, readouts, alerts, charts)
  layouts/    RACE / MINIMAL / ENDURANCE / ENGINEERING
  pages/      ENGINE / TELEMETRY / LAP DATA screen pages
  wheel/      800×480 screen + steering wheel
  settings/   settings panel + form controls
  app/        app shell, top bar, simulation dock
```

The dash display renders at a fixed 800×480 design resolution and scales uniformly to fit, so layouts look identical at any window size.

## Disclaimer

The simulation is a simplified model built to look plausible on a dashboard. It does **not** represent real vehicle dynamics, engine behaviour, or hydrogen consumption. The safety-status indicators are simulated demonstration signals. The prototype performs no safety monitoring, reads or verifies no real sensor inputs, and makes no claim of compliance with Formula Student rules.
