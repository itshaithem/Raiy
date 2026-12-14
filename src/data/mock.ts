/* ============================================================
   MOCK DATA — one object, copied from prototype/index.html (DATA).
   Replace with live ESP32 sensor data via src/data/esp32.ts.
   ============================================================ */
import type { FarmData, ZoneStatus } from './types';

export const DATA: FarmData = {
  farm: { name: 'Liwa farm', location: 'Liwa, Al Dhafra', lat: 23.13, lon: 53.77, areaHa: 3.2, palms: 412, lines: 6, zones: 4 },
  rows: [34, 34, 36, 34, 34, 34, 34, 34, 34, 36, 34, 34], // palms per row; 2 rows per irrigation line
  zones: [
    { id: 1, status: 'healthy', lines: [1, 2], rate: 12.4, litres: 4620, moisture: 31, ec: 3.1, health: 91, sched: [[4, 5.5]] },
    { id: 2, status: 'healthy', lines: [3], rate: 8.6, litres: 2310, moisture: 28, ec: 3.4, health: 86, sched: [[5.5, 6.5]] },
    { id: 3, status: 'salt', lines: [4, 5], rate: 11.8, litres: 4480, moisture: 26, ec: 6.8, health: 68, sched: [[22, 23.5]] },
    { id: 4, status: 'stressed', lines: [6], rate: 7.2, litres: 1990, moisture: 21, ec: 4.4, health: 74, sched: [[3, 4]] },
  ],
  // one valve per irrigation line
  valves: [
    { id: 1, line: 1, zone: 1, rate: 6.2 },
    { id: 2, line: 2, zone: 1, rate: 6.2 },
    { id: 3, line: 3, zone: 2, rate: 8.6 },
    { id: 4, line: 4, zone: 3, rate: 5.9 },
    { id: 5, line: 5, zone: 3, rate: 5.9 },
    { id: 6, line: 6, zone: 4, rate: 7.2 },
  ],
  sensors: { waterEC: 2.9, targetToday: 15300, leakResidual: 1.6 },
  flush: { zone: 3, start: 2, end: 2 + 20 / 60 },
  kpis: { savedPct: 31, litresSaved: 48600, salinityDelta: -4, leaks: 1 },
  weekly: {
    days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    daysAr: ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'],
    manual: [54, 56, 53, 55, 54, 55, 54],
    smart: [38, 37, 37, 38, 36, 38, 38],
  },
  salinity: {
    safeMax: 4,
    z: [
      [3.3, 3.3, 3.2, 3.2, 3.2, 3.1, 3.1, 3.1, 3.1, 3.0, 3.1, 3.0, 3.1, 3.1],
      [3.6, 3.6, 3.5, 3.5, 3.5, 3.4, 3.4, 3.4, 3.4, 3.3, 3.4, 3.4, 3.3, 3.4],
      [6.6, 6.5, 6.4, 6.3, 6.2, 6.1, 6.0, 6.0, 6.0, 6.1, 6.2, 6.3, 6.5, 6.8],
      [4.9, 4.9, 4.8, 4.8, 4.7, 4.7, 4.6, 4.5, 4.4, 4.4, 4.4, 4.4, 4.4, 4.4],
    ],
  },
  alerts: [
    { id: 'leak', level: 'crit', line: 2 },
    { id: 'salt', level: 'warn', zone: 3 },
    { id: 'dawn', level: 'warn', zone: 4 },
  ],
};

export const STC: Record<ZoneStatus, string> = { healthy: '#6FA84A', stressed: '#C8782A', salt: '#E2583E' };
export const ZCOL = ['#6FA84A', '#9BC26E', '#E2583E', '#C8782A'];

/* ---------- Real satellite image for the Detect screen ---------- */
// Esri World Imagery, zoom 18, 4×4 tiles (x 170226–170229, y 113752–113755) over a date-palm farm in Liwa.
// The farm overlay (boundary, palms, lines) is centred on pixel `center`.
export const SATELLITE = {
  src: '/satellite/liwa-farm.jpg',
  size: 1024,
  metresPerPixel: 0.5492,
  center: [690, 520] as [number, number],
  centerLatLon: [23.12769, 53.77354] as [number, number],
  attribution: 'Imagery: Esri, Maxar, Earthstar Geographics, and the GIS User Community',
};
