# Raiy (ري) — smart irrigation & salinity platform for date palm farms, Al Dhafra

"Every drop, every palm." Hackathon demo for judges: must feel cinematic, premium and alive, at 60fps.

## What is here
- `prototype/index.html` — the WORKING reference demo (single file, Three.js r128 from CDN). Open it in a browser to see every screen and the 60-second "Play demo" story. Treat it as the spec: behaviour, copy (EN + AR), layout, timings and mock data all come from it.
- `design-system/` — the Raiy design system: `README.md` (brand book: voice, colour rules, motion, RTL, accessibility), `tokens.json` (colours for Night/Day themes, type scale, spacing, radius, shadows, blur), `components/bundle.css` + `components/<Name>/` (preview.html + README.md guidelines for Button, GlassPanel, ValveToggle, StatusChip, KpiCard, Gauge, AlertCard, PalmTooltip, AiRecommendation), `assets/Patterns/sadu-tile.svg`.

## Task: rebuild the prototype as a real project
1. Scaffold **Vite + React + TypeScript**. Use **react-three-fiber** + **@react-three/drei** for the 3D twin, **zustand** for state, plain CSS modules or CSS variables generated from `design-system/tokens.json` (Night is the default theme). Fonts: Manrope + IBM Plex Sans Arabic (Google Fonts). Pin exact dependency versions.
2. Port the screens, keeping the prototype's look and behaviour:
   1. Landing — dot globe zooming to Liwa, "Find my farm" CTA.
   2. Detect — satellite view, scan line, gold boundary, palms detected one by one, counters (palms 412, area 3.2 ha, lines 6, zones 4, valves 6, pumps 1), NDVI health layer, "Build my 3D farm".
   3. 3D twin — instanced low-poly palms with swaying fronds (keep the vertex-shader sway), basins, pump house, main pipe, 6 branch lines, **6 valves V1–V6 (one per line) with floating labels**, zone tints, day/night, hover tooltip, click to focus.
   4. Control — valves grouped by zone with per-valve switches, "x / 6 open", smart mode + AI recommendation card (Accept/Edit), 24-hour schedule dial, live strip (main flow gauge, water EC gauge, valves open dots + pump status, water used vs target). Opening a valve starts glowing water particles from the pump into that line and fills the basins.
   5. Insights — count-up KPIs, manual vs smart bar chart, salinity per zone with safe band, alert feed with "Locate in 3D" (flies camera to Line 2 leak, pipe pulses coral), impact card.
   - Demo mode: the same 10-step captioned 60-second story as `prototype/index.html` (`playBtn` handler).
   - EN/AR toggle with full RTL (`dir="rtl"`); copy is in the prototype's `T` object.
3. Keep **all mock data in one module** (`src/data/mock.ts`, copied from the prototype's `DATA` object). Put it behind a `DataSource` interface so a live source can replace it.
4. Add `src/data/esp32.ts`: a live source that reads sensor readings over WebSocket or MQTT-over-WebSocket (configurable URL in `.env`), mapping to: per-valve `{id, open, flowLpm}`, per-zone `{soilMoisturePct, soilEC_dSm, litresToday}`, `{mainFlowLpm, waterEC_dSm, pumpRunning}`. Toggling a valve in the UI sends `{cmd:"valve", id, open}`. Falls back to mock when not connected; show a small "Live / Demo data" badge.
5. Quality bar: 60fps on a laptop (instanced meshes, no per-frame React re-renders for particles; mutate refs in `useFrame`), `prefers-reduced-motion` respected, text contrast per the design system, responsive down to a 1024×768 tablet.

## Rules
- Follow `design-system/README.md`: one gold CTA per screen, water always glows, status colours always paired with a word, Date Brown never as text.
- Don't invent new colours or fonts; use tokens.
- Satellite imagery: if a real image is added later (e.g. Esri World Imagery or a Google Earth screenshot of a Liwa farm), keep the provider's attribution visible on screen.

## Run
`npm install` then `npm run dev`. Provide `npm run build` for a static deploy (e.g. Vercel).
