# Raiy — ري

**Every drop, every palm.** · كل قطرة، لكل نخلة

Raiy is a smart irrigation and salinity platform for date palm farms in Al Dhafra, UAE. This system dresses its demo and product UI: a 3D digital twin of the farm, valve controls, salinity gauges and insight dashboards. The mood is **desert night meets living oasis**: a dark, warm ground; gold that feels like Khalas dates; water that glows.

## Voice and content

- **Farmer first, then judge.** Say what is happening to the palms and what to do: “Zone 3: salt rising. Run a 20-minute leaching flush tonight at 02:00.” Not “Anomaly detected in EC telemetry.”
- **Numbers carry the story.** Lead with the figure, then the unit, then the meaning: *31%* water saved this week.
- **Short, calm, exact.** Sentence case. No exclamation marks in alerts. Name the place (Zone, Line, Palm ID) in every alert.
- **Bilingual by default.** Every string ships in English and Arabic. Arabic is not a translation afterthought: it gets the `arabic` family, RTL layout and its own taller leading (`ar-display`, `ar-body`). Use Western numerals in the app UI for sensor values in both languages; Arabic-Indic numerals are fine in marketing copy.
- Units: L, L/min, ha, dS/m (soil EC), %, 24-hour time (02:00).

## Colour

The palette comes from the date palm. Night is the default theme; Day is a warm, sunlit sand theme for printouts and bright rooms.

| Role | Token | Night | Use |
| --- | --- | --- | --- |
| Ground | `surface-page` | Desert Night #14110D | Page and 3D scene |
| Panels | `surface-glass` over `blur-glass` | Palm Shadow #1E1A14 at 62% | Floating panels |
| Primary | `frond-deep` | #1F5A32 | Selected, filled, active |
| Healthy | `status-healthy` | Fresh Frond #6FA84A | Healthy zones, success |
| Accent | `khalas-gold` / `accent` | #E3B04B | CTAs, highlights, gold hairlines |
| Warning | `status-stressed` | Ripe Date Amber #C8782A | Stressed zones |
| Critical | `status-critical` | Salt Alert Coral #E2583E | Salt risk, leaks |
| Water | `water` + `glow-water` | Oasis Water #2BC4D0 | Flow, live data |
| Text | `text-primary` | Sand #E9D8B4 | All primary text |

Rules:

- **Gold is rare.** One gold CTA per screen. Gold otherwise appears only as `border-gold` hairlines and small highlights.
- **Water always glows.** Anything showing water or a live reading uses `water` with `glow-water`. Nothing else glows except a critical alert (`glow-critical`) and the CTA on hover (`glow-gold`).
- **Status triad: green, amber, coral.** They differ in lightness as well as hue, but always pair them with a word or icon (Healthy / Stressed / Salt risk) so they never rely on colour alone.
- **Date Brown is a border, not a text colour.** At 2.0:1 on Desert Night it fails as text; use `text-secondary` for captions.
- Never use `frond-deep` as text on Night (2.3:1); use it as a fill with Sand text (5.8:1).

## Type

- **Manrope** (Google Fonts, weights 400–800) for English; **IBM Plex Sans Arabic** (400, 500, 700) for Arabic. Load both from Google Fonts. Fallbacks: Inter, then system-ui; Tahoma for Arabic.
- Metrics are big and bold: `metric-xl` (56/800) for KPIs, `metric` (32/700) for gauges and counters. Always set `font-variant-numeric: tabular-nums` so ticking counters don't jitter.
- `label` is an uppercase eyebrow (11px, 0.12em tracking) above every metric.
- Arabic styles are set one step larger with ~1.5 leading; never letter-space Arabic.

## Surfaces, depth and texture

- **Glass panels**: `surface-glass`, `backdrop-filter: blur(var(--blur-glass))`, a 1px `border-subtle` outline, a 1px `border-gold` top edge, `radius-lg`, `shadow-panel`, padding `space-5`.
- **Gold hairlines** separate sections inside panels. One pixel, never thicker.
- **Sadu texture**: the `Patterns/sadu-tile.svg` repeat at 3–6% opacity over the page background (`.ry-sadu`). It should only be noticed on a second look.
- **Sand drift**: a slow particle layer of `sand` dots at 10–20% opacity behind everything. Keep it under ~150 particles and pause it when the tab is hidden.

## Motion

- Easing `cubic-bezier(0.22, 1, 0.36, 1)` for anything that moves into place; 180ms for controls, 320ms for panels, 900–1400ms for camera flights between screens.
- Counters count up over ~1.2s with ease-out; gauges sweep to value.
- Water particles flow continuously while a valve is open; a closing valve drains its line over ~800ms rather than cutting instantly.
- Critical items pulse (`glow-critical`, 1.6s loop). Nothing else loops except water and the sand drift.
- Respect `prefers-reduced-motion`: replace flights with cross-fades, stop pulsing and drift, keep water as a static glow.

## Iconography

No icon set is defined yet. Use a 1.5px-stroke outline set (for example Lucide) at 16/20/24px in `text-primary`, `accent` or a status colour. Water-related icons take `water` and its glow. There is no logo mark: the wordmark is “Raiy” set in Manrope 800 next to “ري” in IBM Plex Sans Arabic 700.

## Layout and RTL

- Desktop first (1440 wide), must hold at tablet (1024 × 768). Floating panels sit `space-6` from screen edges over the 3D scene.
- In Arabic, mirror the whole layout with `dir="rtl"`: the control panel moves to the right, progress and gauges fill from the right, chevrons flip. Numbers, the 24-hour dial and 3D camera controls do not mirror.

## Components

Styled as plain CSS classes in `components/bundle.css` (prefix `ry-`), so they drop into React, React Three Fiber overlays or plain HTML: Button, Glass panel, Valve toggle, Status chip, KPI card, Gauge, Alert card, Palm tooltip, AI recommendation. See each component's guidelines.

## Accessibility

Text meets 4.5:1 on its surface in both themes (3:1 for 24px+ and control outlines). Every toggle is a real `button` with `role="switch"` and `aria-checked`. Focus is a 2px `focus-ring` with 2px offset. Alerts are announced with `role="status"` (critical: `role="alert"`).
