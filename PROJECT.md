# Raiy (ري): every drop, every palm

Smart irrigation and salinity platform for date palm farms in Al Dhafra, UAE. This is the hackathon demo, rebuilt from `prototype/index.html` as a real project: **Vite + React + TypeScript**, **react-three-fiber / drei** for the 3D twin, **zustand** for state.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static build in dist/ (Vercel, Netlify, any static host)
```

`npm run dev` and `npm run build` first regenerate `src/styles/tokens.css` from `design-system/tokens.json`.

## Screens

1. **Landing**: dot globe that zooms to Liwa.
2. **Detect**: a real satellite image of a Liwa date-palm farm (Esri World Imagery), with a scan line, gold boundary, palms detected one by one, counters and the NDVI health layer.
3. **3D twin**: 412 instanced palms with swaying fronds, pump house, main pipe, 6 lines, valves V1–V6 with labels, zone tints, day/night, hover tooltip, click to focus.
4. **Control**: per-valve switches by zone, Smart mode + AI recommendation, 24-hour dial and live strip. Opening a valve sends glowing water into that line and fills the basins.
5. **Insights**: KPIs, manual vs smart week, salinity by zone, alerts with "Locate in 3D", impact card.

**Play demo** runs the same 10-step, 60-second captioned story as the prototype. **العربية** switches to Arabic with full RTL.

## Project layout

| Path | What |
| --- | --- |
| `prototype/index.html` | Original single-file reference demo (unchanged) |
| `design-system/` | Brand book, tokens, component CSS (unchanged) |
| `src/data/mock.ts` | All mock data (the prototype's `DATA`) + satellite image metadata |
| `src/data/source.ts` | `DataSource` interface + mock source |
| `src/data/esp32.ts` | Live ESP32 source (WebSocket or MQTT over WebSocket) |
| `src/store.ts` | App state and actions (zustand) |
| `src/i18n.ts` | EN + AR copy (the prototype's `T`) |
| `src/three/` | 3D twin (`Farm.tsx`: geometry, instancing, water, camera flights in `useFrame`) |
| `src/components/` | Screens and overlays |
| `src/demo.ts` | The 60-second demo script |
| `public/satellite/liwa-farm.jpg` | Esri World Imagery, zoom 18, Liwa farm near 23.1277°N, 53.7735°E |

## Real farm, palm by palm

- **Satellite zoom:** 14 Esri World Imagery levels (`public/satellite/z5…z18.jpg`), all centred on one real date-palm farm in Liwa (23.126°N, 53.771°E).
- **Palm detection** (`src/lib/palmDetect.ts`) runs in the browser on the zoom-18 image: 528 palms on 3.4 ha. The 3D twin uses those real positions, with the satellite image as its ground.
- **Palm valves:** every palm has its own small valve on the drip line. Toggle it from the palm's side panel or by clicking it in 3D, or open/close a whole line from the zone panel. A closed palm gets no water, and its line's flow drops.
- **Hardware page** (⚙ Hardware in the top bar): illustrated field kit and how water and data move. `npm run hardware` exports the illustrations to `docs/hardware/*.png`.

## Valve details and the AI planner

- **Click any valve** to open its water card. Line valves V1–V6 (in 3D or the valve list) show litres today against target, flow, pressure, open palm valves, a 24-hour flow chart, litres per palm, the next run, and timed runs (15, 30 or 60 min). A palm or palm valve shows that palm's litres against target, drip rate, last and next watering, and a 7-day history.
- **Smart mode → "See tonight's AI plan"** (`src/lib/planner.ts`): an explainable planner that works out tonight's watering for every zone from the forecast (ET₀), soil moisture, root-zone salinity (FAO-29 leaching requirement), palm stress, open palm valves and pump capacity. It packs the runs into the cool night (22:00–06:00), driest and saltiest zones first, and shows why each zone gets its water. Pick a goal (save water / balanced / best yield), then **Apply plan** to put the runs on the schedule dial.

## Diagrams for presenting

- `docs/system/workflow.png`: how Raiy works, from the well to every palm. It shows the water path and the sense-and-control layer.
- `docs/system/farm-map.png`: the real farm from above, with every detected palm, its valve and drip tube, the lines, line valves, zones, soil probes, pump, controller and alerts.
- `docs/hardware/all-hardware.png`: all the field hardware in one image.

Regenerate them with `npm run diagrams` and `npm run hardware`. The map uses `docs/system/detection.json`, the palms exactly as the app detects them in the browser.

## Live data from an ESP32

Copy `.env.example` to `.env` and set `VITE_ESP32_URL`. With no URL, the app runs on demo data. The top bar shows **Demo data**, **Connecting…** or **Live data**. If no reading arrives for 15 s, the app falls back to demo data and keeps reconnecting.

- `VITE_ESP32_PROTOCOL=ws`: plain WebSocket, JSON messages.
- `VITE_ESP32_PROTOCOL=mqtt`: MQTT over WebSocket. The app subscribes to `VITE_MQTT_STATE_TOPIC` and publishes commands to `VITE_MQTT_CMD_TOPIC`.

Readings (every part optional):

```json
{
  "valves": [{ "id": 1, "open": true, "flowLpm": 6.1 }],
  "zones":  [{ "id": 1, "soilMoisturePct": 31, "soilEC_dSm": 3.1, "litresToday": 4620 }],
  "farm":   { "mainFlowLpm": 12.3, "waterEC_dSm": 2.9, "pumpRunning": true }
}
```

Optional palm valve states: `"palms": [{ "id": 52, "open": false }]` (palm number, 1-based).

Commands from the UI:
- `{ "cmd": "valve", "id": 1, "open": true }` for line valves V1–V6
- `{ "cmd": "palmValve", "id": 52, "open": false }` for the valve at palm P-052

With live hardware, a switch shows "Opening…/Closing…" until the controller confirms. If no confirmation arrives within 6 s, it stays as it was and an error banner appears.

## Satellite imagery

The Detect screen uses a real Esri World Imagery image of a date-palm farm in Liwa. The provider's attribution is shown on screen, as the brief requires. Check Esri's terms of use before a commercial or production deployment. To use your own farm, replace `public/satellite/liwa-farm.jpg` and update `SATELLITE` in `src/data/mock.ts` (metres per pixel and the farm's centre pixel).

## Quality

- No per-frame React renders: water particles, basins, sway and camera flights mutate three.js objects in `useFrame`. The 3D bundle loads only when the twin is first opened.
- `prefers-reduced-motion`: flights jump, pulses and drift stop, and water shows as a static glow.
- Responsive down to a 1024×768 tablet. Colours come from design tokens.
