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
| **Physical display** | Laid out in millimetres of the real wheel opening (4 design px = 1 mm). The default 180 × 85 mm is **provisional**. Width, height, aspect ratio, hidden frame margins and screw positions are all configurable (Settings → Display & mounting). Content never leaves the usable area. Openings smaller than the layout minimum are scaled down uniformly, and Settings shows the resulting physical text size. |
| **Previews** | **SCREEN**: the dashboard alone. **ON WHEEL → PHOTO**: the live dashboard perspective-mapped into the display opening of your wheel photo after a four-corner calibration. Approximate, not CAD-accurate. **ON WHEEL → SCHEMATIC**: a to-scale drawing of the opening, margins and screws; the default until a photo is loaded. `V` toggles. |
| **Layouts** | RACE (default), MINIMAL, ENDURANCE, ENGINEERING, designed for the wide compact opening. Switch from the dock, Settings, or `L`. RPM is shown as a bar by default; an arc style is optional. |
| **Pages** | DRIVER · ENGINE · TELEMETRY · LAP DATA · SETTINGS. `P` cycles the on-screen pages. |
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

## Wheel photo

Load a photo in the app (ON WHEEL → *Load wheel photo…*, or drop a file on the preview), then click *Calibrate opening* and drag the four corners onto the display opening. To share it with the team, commit it as `public/reference/wheel.jpg` together with the calibration JSON (see `public/reference/README.md`).

## Readability rules on the screen

* Smallest text: 14 design px = **3.5 mm**. Labels are 15–16 px; values are 26 px and up.
* Gear digit: about 35 mm tall on the 180 × 85 mm opening (RACE).
* Warnings take over the bottom row only. They never cover gear, RPM or speed.

## Keyboard

`Space` start/stop · `↑`/`↓` gear · `N` neutral · `W`/`S` throttle/brake (manual, hold) · `L` layout · `P` page · `T` theme · `A` acknowledge · `K` pit limiter · `V` view · `R` reset

## Architecture

```
src/
  data/       DashFrame contract + telemetry store. The ONLY thing the dashboard reads (see src/data/README.md)
  sim/        simulation engine + simSource.ts adapter (sim state → DashFrame)
  dash/       visualization: Screen, layouts, pages, components, warning logic. Never imports sim/
  preview/    photo overlay (homography), calibration, to-scale mounting schematic
  config/     display geometry, vehicle constants, track, themes, channels, safety defaults
  store/      settings (persisted) and the simulation controller
  settings/   settings panel
  app/        app shell, dock, keyboard actions
```

The visualization layer is separated from any data source. A future CAN / ECU adapter (e.g. through a gateway in the TTControl HY-TTC580 environment) would publish `DashFrame`s and leave `src/dash` untouched. The prototype itself does **not** communicate with any hardware. `src/__tests__/layering.test.ts` enforces the separation.

## Disclaimer

The simulation is a simplified model built to look plausible on a dashboard. It does **not** represent real vehicle dynamics, engine behaviour, or hydrogen consumption. The safety-status indicators are simulated demonstration signals. The prototype performs no safety monitoring, reads or verifies no real sensor inputs, and makes no claim of compliance with Formula Student rules.
