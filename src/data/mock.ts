/* ============================================================
   MOCK DATA — one object, copied from prototype/index.html (DATA).
   Replace with live ESP32 sensor data via src/data/esp32.ts.
   ============================================================ */
import type { FarmData, ZoneStatus } from './types';

export const DATA: FarmData = {
  farm: { name: 'Liwa farm', location: 'Liwa, Al Dhafra', lat: 23.12596, lon: 53.77052, areaHa: 3.4, palms: 528, lines: 6, zones: 4 },
  // palms per row (2 rows per irrigation line). The live layout is rebuilt from the satellite
  // palm count by layoutPalms() in src/lib/layout.ts; these are the defaults for 528 palms.
  rows: [44, 44, 44, 44, 44, 44, 44, 44, 44, 44, 44, 44],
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

/* ---------- Real satellite imagery (Detect screen) ---------- */
// Esri World Imagery, one 1024×1024 image per zoom level (5 = Arabia … 18 = the farm),
// every image centred on the same real date-palm farm in Liwa, Al Dhafra.
// Built with Web Mercator tiles, so level z has metresPerPixel18 × 2^(18 − z) metres per pixel.
export const SATELLITE = {
  levels: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18],
  src: (z: number) => `/satellite/z${z}.jpg`,
  size: 1024,
  metresPerPixel18: 0.54919,
  center: [23.12596, 53.77052] as [number, number],
  attribution: 'Imagery: Esri, Maxar, Earthstar Geographics, and the GIS User Community',
};

/** Places labelled during the zoom from space to the farm. */
export const PLACES = {
  uae: { lat: 24.0, lon: 54.6, en: 'United Arab Emirates', ar: 'الإمارات العربية المتحدة' },
  abuDhabi: { lat: 24.45, lon: 54.37, en: 'Abu Dhabi', ar: 'أبوظبي' },
  dhafra: { lat: 23.55, lon: 52.9, en: 'Al Dhafra Region', ar: 'منطقة الظفرة' },
  liwa: { lat: 23.13, lon: 53.79, en: 'Liwa Oasis', ar: 'واحة ليوا' },
};
