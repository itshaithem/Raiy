# Raiy (ري) · Every drop, every palm

**Smart irrigation and salinity care for the date palm farms of Al Dhafra, UAE.**
كل قطرة، لكل نخلة

Raiy finds a real farm on satellite imagery, detects every palm, turns the farm into a live 3D digital twin and lets the farmer water each line or each single palm. An AI planner works out the best watering for tonight. Bilingual (English / Arabic, full RTL).

**Live demo:** https://raiy-rho.vercel.app

![How Raiy works](docs/system/workflow.png)

---

## Contents

- [What it does](#what-it-does)
- [Screens](#screens)
- [Valve details](#valve-details)
- [Smart mode: the AI planner](#smart-mode-the-ai-planner)
- [The real farm](#the-real-farm)
- [Hardware](#hardware)
- [Live data from an ESP32](#live-data-from-an-esp32)
- [Run it](#run-it)
- [Deploy](#deploy)
- [Project layout](#project-layout)
- [Design system](#design-system)
- [Quality and accessibility](#quality-and-accessibility)
- [Diagrams for presenting](#diagrams-for-presenting)
- [Data, imagery and honest limits](#data-imagery-and-honest-limits)
- [Original handoff](#original-handoff)

---

## What it does

| | |
| --- | --- |
| **Find the farm** | Zoom from a globe that highlights the UAE, down through 14 levels of real satellite imagery, to one date-palm farm in Liwa. |
| **Detect palms** | The browser finds every palm crown on the satellite image: **528 palms on 3.4 ha** (210 × 161 m). It counts the palms first, then draws the boundary, irrigation lines and valves. |
| **3D digital twin** | Every detected palm in its real position, on the real satellite ground, with pump, main pipe, 6 lines, 6 line valves and **one small valve per palm**. Water flows and fills each basin. |
| **Control** | Open a line or a single palm. Click any valve for its water figures. Timed runs, Smart mode, 24-hour schedule, live gauges. |
| **AI planner** | Plans tonight's watering for each zone from the weather, soil moisture, salinity, palm stress and pump limits, and explains every decision. About 30% less water than the manual schedule. |
| **Insights** | Water saved, litres per palm, salinity per zone, leak and salt alerts with "Locate in 3D". |

## Screens

1. **Landing**: a dot globe with the UAE outlined in glowing dots and labelled. It sways around the UAE so it stays in view.
2. **Detect**: "Find my farm" flies from Arabia to the farm through real Esri imagery, with place labels on the way (United Arab Emirates → Abu Dhabi → Al Dhafra Region → Liwa Oasis → Your farm). **Scan farm** runs palm detection: palms counted one by one, then the boundary traced around them, then lines, valves and zones. Also: the satellite health layer (NDVI style), scroll to zoom, drag to pan, double-click to reset.
3. **3D twin**: 528 instanced palms with swaying fronds (vertex shader), the real satellite image as ground, pump house, main pipe, 6 lines, line valves V1–V6 with floating labels, a valve and drip tube at every palm, zone tints, day/night, hover tooltips, click to focus.
4. **Control**: valves grouped by zone with per-line switches and palm-valve counts, Smart mode with the AI recommendation (Accept / Edit) and the AI planner, a 24-hour schedule dial, and the live strip (main flow, water EC, valves open, pump, water used against target).
5. **Insights**: count-up KPIs, manual vs smart week, root-zone salinity by zone with the safe band, an alert feed with "Locate in 3D" (flies to the Line 2 leak), and the impact card.
6. **⚙ Hardware**: illustrated field kit and how water and data move (see [Hardware](#hardware)).

**▶ Play demo** runs a 10-step, 60-second captioned story through all of it. **العربية** switches the whole app to Arabic with right-to-left layout.

## Valve details

Click any valve, in 3D or in the lists. The switch is inside the card, so a click never toggles a valve by accident.

**Line valve V1–V6**
- Water ring: litres today against the line's target
- Flow now (L/min), pressure (bar), palm valves open on the line
- On/off switch, and **Run for 15 / 30 / 60 min** with a countdown; the valve then closes itself
- 24-hour flow chart with a "now" marker, and the next run
- Litres for every palm on the line (closed palms in coral), with Open all / Close all

**Palm and palm valve**
- Water ring: the palm's litres today against its target
- Soil moisture, soil salinity, health score
- The palm's own valve switch, with drip rate (L/h)
- Last 7 days of water, last watering and next run

## Smart mode: the AI planner

Turn on **Smart mode** in Control, then click **✦ See tonight's AI plan**.

Raiy plans tonight's watering for every zone and shows why. Every step is a standard irrigation formula, so the farmer can check each decision:

1. **Base need per palm** = ET₀ from the forecast × date palm crop coefficient (Kc 0.9) × shaded area ÷ drip efficiency.
2. **Adjusted per zone** for:
   - **soil moisture** against a 28–32% target (dry soil gets more, wet soil less)
   - **root-zone salinity**: above 4 dS/m it adds extra leaching water, using the FAO-29 leaching requirement for the well water
   - **palm stress** (health score below 80)
3. **Only palms whose own valve is open** are counted.
4. **Packed into the cool night** (22:00–06:00, least evaporation), driest and saltiest zones first, never above pump capacity.
5. **Goal**: Save water / Balanced / Best yield scales the plan.

The drawer shows the inputs (forecast, well-water salinity), total litres, savings against the manual schedule, base need per palm, when everything finishes, a timeline per zone with its reasons (e.g. *Soil dry 21% +20%*, *Salt: leaching 4.4 dS/m +17%*), and the pump load. **Apply plan** puts the runs on the schedule dial and the valve cards.

Code: `src/lib/planner.ts`.

## The real farm

![Farm map](docs/system/farm-map.png)

- **Imagery:** Esri World Imagery, 14 zoom levels (`public/satellite/z5.jpg` … `z18.jpg`), each 1024 × 1024 and centred on the same date-palm farm in Liwa (23.126°N, 53.771°E).
- **Palm detection** (`src/lib/palmDetect.ts`) runs in the browser in about 20–40 ms:
  1. score each pixel by darkness × greenness (grey roads and roofs score 0)
  2. smooth the score
  3. keep one local maximum per crown (about 3.3 m apart)
  4. drop isolated hits: a farm palm has 3+ neighbours within 12 m
  5. the farm boundary is the 2nd–98th percentile box of the cluster
- **The twin follows the detection.** The 3D farm uses the detected palm positions, scaled so the farm is 166 units wide, with the zoom-17 and zoom-18 images as its ground. Lines are spaced evenly across the boundary; each palm is fed by the nearest line.

## Hardware

![Hardware](docs/hardware/all-hardware.png)

| Device | Role | Typical spec | On this farm |
| --- | --- | --- | --- |
| Field controller | Reads every sensor, runs the schedule, opens and closes valves | ESP32, Wi-Fi + LoRa, IP65 box, 20 W solar + LiFePO₄ battery, 6 relay outputs, RS-485 | 1 |
| Line valve | Lets water into one irrigation line | 1½" PVC solenoid valve, 24 V AC or 12 V DC latching | 6 |
| Palm valve | One small valve at every palm: water, skip or flush each tree | 16 mm latching micro-solenoid, 12 V DC pulse, bubbler ring in the basin | 528 |
| Line node | Drives all palm valves on a line (one link per line, not per palm) | Sealed node, up to 128 latching outputs, RS-485 or LoRa | 6 |
| Pump + speed drive | Pumps groundwater; pressure follows the number of open valves | Borehole pump, VFD, outlet pressure sensor | 1 |
| Flow meter | Measures every litre; flow after a valve closes means a leak | Inline pulse-output meter | 1 |
| Water salinity sensor | Checks well-water salinity before it reaches the palms | Inline EC probe, 0–10 dS/m, temperature compensated | 1 |
| Soil probe | Moisture and salinity in the root zone | Moisture + soil EC at 30, 60, 90 cm, solar head, LoRa | 4 (one per zone) |

These are illustrations of generic, off-the-shelf part types, not specific brands. In the app: **⚙ Hardware** in the top bar.

## Live data from an ESP32

With no URL set, the app runs on demo data. To connect real hardware, copy `.env.example` to `.env` and set:

```bash
VITE_ESP32_PROTOCOL=ws            # ws = plain WebSocket, mqtt = MQTT over WebSocket
VITE_ESP32_URL=ws://192.168.4.1:81
VITE_MQTT_STATE_TOPIC=raiy/farm/state   # mqtt only
VITE_MQTT_CMD_TOPIC=raiy/farm/cmd       # mqtt only
VITE_MQTT_USERNAME=
VITE_MQTT_PASSWORD=
```

The top bar shows **Demo data**, **Connecting…** or **Live data**. If no reading arrives for 15 s, the app falls back to demo data and keeps reconnecting.

**Readings from the controller** (JSON, every part optional):

```json
{
  "valves": [{ "id": 1, "open": true, "flowLpm": 6.1 }],
  "palms":  [{ "id": 52, "open": false }],
  "zones":  [{ "id": 1, "soilMoisturePct": 31, "soilEC_dSm": 3.1, "litresToday": 4620 }],
  "farm":   { "mainFlowLpm": 12.3, "waterEC_dSm": 2.9, "pumpRunning": true }
}
```

`palms[].id` is the palm number, 1-based (P-052 = 52).

**Commands from the app:**

```json
{ "cmd": "valve", "id": 1, "open": true }
{ "cmd": "palmValve", "id": 52, "open": false }
```

With live hardware, a switch shows **Opening… / Closing…** until the controller confirms. If no confirmation arrives within 6 s, the switch stays as it was and an error banner appears. With live hardware the schedule dial shows the real time; the demo story is set at 21:40.

Code: `src/data/esp32.ts`, behind the `DataSource` interface in `src/data/source.ts`.

## Run it

Needs Node.js 22+ (developed on Node 26).

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # type check + static build in dist/
npm run preview      # serve the build locally
npm run hardware     # export hardware illustrations → docs/hardware/*.png
npm run diagrams     # export workflow + farm map → docs/system/*.png
```

`npm run dev` and `npm run build` regenerate `src/styles/tokens.css` from `design-system/tokens.json` first. Fonts (Manrope, IBM Plex Sans Arabic) and all satellite images are bundled, so the demo works offline once loaded.

## Deploy

The live site is on Vercel (team `hackathon-notime`, project `raiy`). Vite is detected automatically; there's no extra config.

```bash
npx vercel deploy --prod
```

Deploys are run from this folder; pushing to GitHub doesn't redeploy unless the repo is connected in the Vercel dashboard (Project → Settings → Git).

## Project layout

| Path | What |
| --- | --- |
| `src/App.tsx`, `src/main.tsx` | App shell, fonts, styles |
| `src/store.ts` | App state and actions (zustand): screens, valves, palm valves, timers, AI plan, live data |
| `src/i18n.ts` | All copy, English + Arabic |
| `src/demo.ts` | The 60-second demo script |
| `src/data/mock.ts` | All mock data (zones, valves, weekly, salinity, alerts) + satellite metadata + places |
| `src/data/source.ts` | `DataSource` interface and the mock source |
| `src/data/esp32.ts` | Live ESP32 source (WebSocket / MQTT) |
| `src/lib/imagery.ts` | Loads the 14 imagery levels, runs palm detection, retry |
| `src/lib/palmDetect.ts` | Palm detection (browser and Node) |
| `src/lib/layout.ts` | Farm layout: real detected palms, lines, boundary (with a grid fallback) |
| `src/lib/planner.ts` | Smart mode AI planner |
| `src/lib/water.ts` | Water figures for the valve and palm cards |
| `src/three/` | 3D twin: `Farm.tsx` (geometry, instancing, water, palm valves, camera flights), `Scene3D.tsx`, `Stage.tsx` (lazy loading, error guard) |
| `src/components/` | Screens and panels: Landing, Detect, TwinHud, Control, SidePanel (valve / palm / zone cards), AiPlan, Insights, Hardware, Tooltip, TopBar, Banner, Overlays |
| `src/hardware/` | Hardware illustrations (SVG) and device data |
| `scripts/` | Token generator, hardware and diagram exporters |
| `public/satellite/` | Satellite imagery, zoom 5–18 |
| `docs/` | Exported diagrams and hardware images |
| `prototype/index.html` | Original single-file reference demo (unchanged) |
| `design-system/` | Raiy design system: brand book, tokens, components (unchanged) |
| `CLAUDE.md` | Original build brief (unchanged) |

## Design system

Follows `design-system/README.md`: Night theme by default, one gold call-to-action per screen, water always glows, status colours always paired with a word (Healthy / Stressed / Salt risk), Date Brown never used as text. Colours, spacing, radius, shadows and blur are CSS variables generated from `design-system/tokens.json`.

## Quality and accessibility

- **Performance:** instanced meshes, no React re-renders per frame (water, basins, sway and camera flights update three.js objects directly in `useFrame`). The 3D bundle loads only when the twin is first opened.
- **Loading and errors:** imagery loading progress, a "Building your 3D farm…" overlay, a retry button if imagery fails, an error banner if WebGL or the 3D scene fails (every other screen keeps working), a message if no palms are found.
- **Reduced motion:** with `prefers-reduced-motion`, camera flights jump, pulses and drift stop, and water is a static glow.
- **Accessibility:** every toggle is a real button with `role="switch"` and `aria-checked`, a gold focus ring, `role="status"` / `role="alert"` for live messages, text contrast per the design system.
- **Layout:** desktop first (1440 wide); designed to hold down to a 1024 × 768 tablet.

## Diagrams for presenting

| File | Shows |
| --- | --- |
| `docs/system/workflow.png` | How Raiy works: the water path from the well to every palm, and the sense-and-control layer |
| `docs/system/farm-map.png` | The real farm from above: every detected palm, its valve and drip tube, lines, line valves, zones, soil probes, pump, controller, alerts |
| `docs/hardware/all-hardware.png` | All the field hardware on one image (single devices: `docs/hardware/*.png`) |

Regenerate with `npm run diagrams` and `npm run hardware`. The farm map uses `docs/system/detection.json`, the palms exactly as the app detects them in the browser.

## Data, imagery and honest limits

- **Demo data.** Without an ESP32 connected, sensor readings, litres, weekly figures, salinity history and alerts are sample data for one Liwa farm (`src/data/mock.ts`). The palm positions and farm boundary are real, detected from the satellite image.
- **Weather.** The AI planner uses a fixed sample summer forecast for Liwa; a live version would read a weather service.
- **Planner.** It's a transparent, formula-based model (FAO-style crop water need and leaching requirement), not a trained machine-learning model.
- **Pipes and sensors.** Positions of lines, nodes, probes and the pump are a planned layout; only the palms come from the satellite.
- **Imagery.** Esri World Imagery, credited on screen (*Esri, Maxar, Earthstar Geographics, and the GIS User Community*). Check Esri's terms of use before a commercial or production deployment.
- **Litres counter.** As in the original prototype, "litres today" grows at the valve's L/min rate per second while a valve is open, so the numbers move visibly during the demo.

## Original handoff

This repo started from the Raiy handoff package:

1. Unzip this folder somewhere on your computer (e.g. `Documents/raiy`).
2. Open `prototype/index.html` in Chrome to see the working demo (needs internet for the 3D library and fonts).
3. To have Claude build the full project: open a terminal in this folder and run `claude` (Claude Code), then say:
   "Read CLAUDE.md and build the project."
   Or, in the Claude desktop app, add this folder to a chat and ask the same.
