/* Water figures behind the valve and palm detail cards.
   Derived from the demo data (or live readings) so every number on the card adds up
   with the zone totals shown elsewhere. */
import { DATA } from '../data';
import { PALMS, type Palm } from './layout';
import { valveFlow, type AppState } from '../store';

/** demo clock: the story is set at 21:40 */
export const NOW_H = 21 + 40 / 60;
export const hhmm = (h: number) => {
  const m = Math.round(((h % 24) + 24) % 24 * 60);
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

const zoneOfLine = (line: number) => DATA.zones.find(z => z.lines.includes(line))!;
const palmsOn = (line: number) => PALMS.filter(p => p.line === line);
const zonePalms = (zone: number) => PALMS.filter(p => p.zone === zone).length || 1;

/** irrigation windows for a line today: the zone schedule, plus the leaching flush if accepted */
export function windows(line: number, s: AppState): [number, number][] {
  const z = zoneOfLine(line);
  // an applied AI plan replaces the zone's fixed schedule (hours past 24 wrap to after midnight)
  const ai = s.aiPlan?.find(r => r.zone === z.id);
  const w: [number, number][] = ai ? (ai.end > 24 ? (ai.start >= 24 ? [[ai.start - 24, ai.end - 24]] : [[ai.start, 24], [0, ai.end - 24]]) : [[ai.start, ai.end]]) : z.sched.slice();
  if (s.flush && z.id === DATA.flush.zone) w.push([s.flushStart, s.flushStart + 20 / 60]);
  return w;
}

/** a zone's runs on the 24 h dial (the flush is drawn separately) */
export function zoneWindows(zone: number, s: AppState): [number, number][] {
  const z = DATA.zones[zone - 1];
  return windows(z.lines[0], { ...s, flush: false });
}

export function nextRun(line: number, s: AppState) {
  const starts = windows(line, s).map(([a]) => a);
  const later = starts.filter(a => a > NOW_H).sort((a, b) => a - b)[0];
  const first = starts.sort((a, b) => a - b)[0];
  return later != null ? { at: later, tomorrow: false } : { at: first, tomorrow: true };
}

/** what actually ran today: the fixed schedule (tonight's flush and AI runs are still to come) */
const ranToday = (line: number): [number, number][] => zoneOfLine(line).sched.filter(([a]) => a < NOW_H);

export function lastRun(line: number, _s: AppState) {
  return ranToday(line).sort((a, b) => b[0] - a[0])[0] ?? null;
}

export interface LineStats {
  id: number;
  line: number;
  zone: number;
  palms: Palm[];
  openPalms: number;
  flowNow: number;
  ratedFlow: number;
  pressure: number;
  litresToday: number;
  target: number;
  /** 96 quarter-hour samples of flow (L/min) for the 24 h chart */
  profile: number[];
  perPalm: number[];
}

export function lineStats(id: number, s: AppState): LineStats {
  const v = DATA.valves[id - 1];
  const palms = palmsOn(v.line);
  const z = zoneOfLine(v.line);
  const share = palms.length / zonePalms(z.id);
  const openPalms = palms.filter(p => s.palmValves[p.i] !== false).length;
  const flowNow = valveFlow(id, s);
  const nOpen = DATA.valves.filter(x => s.valves[x.id]).length;
  const pressure = s.valves[id] ? Math.max(0.8, 2.1 - nOpen * 0.12) : 0;
  const wins = ranToday(v.line);
  const profile = Array.from({ length: 96 }, (_, q) => {
    const h = q / 4;
    if (s.valves[id] && h >= NOW_H - 0.25 && h <= NOW_H) return flowNow;
    return wins.some(([a, b]) => h >= a && h < b) ? v.rate : 0;
  });
  const zf = s.litres[z.id - 1] / z.litres;
  return {
    id,
    line: v.line,
    zone: z.id,
    palms,
    openPalms,
    flowNow,
    ratedFlow: v.rate,
    pressure,
    litresToday: s.litres[z.id - 1] * share,
    target: (DATA.sensors.targetToday * palms.length) / Math.max(1, PALMS.length),
    profile,
    perPalm: palms.slice().sort((a, b) => a.x - b.x).map(p => p.litres * zf),
  };
}

export interface PalmStats {
  litresToday: number;
  target: number;
  dripLph: number;
  open: boolean;
  last: [number, number] | null;
  next: { at: number; tomorrow: boolean };
  /** last 7 days, litres; the last bar is today so far */
  week: number[];
}

export function palmStats(p: Palm, s: AppState): PalmStats {
  const z = DATA.zones[p.zone - 1];
  const v = DATA.valves.find(x => x.line === p.line)!;
  const onLine = palmsOn(p.line).length || 1;
  const litresToday = p.litres * (s.litres[z.id - 1] / z.litres);
  const avg = z.litres / zonePalms(z.id);
  const week = DATA.weekly.smart.map((d, i) => (i === 6 ? litresToday : d * (p.litres / avg) * (0.92 + ((p.i * 7 + i * 13) % 17) / 100)));
  return {
    litresToday,
    target: DATA.sensors.targetToday / Math.max(1, PALMS.length),
    dripLph: (v.rate * 60) / onLine,
    open: s.palmValves[p.i] !== false,
    last: lastRun(p.line, s),
    next: nextRun(p.line, s),
    week,
  };
}
