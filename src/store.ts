import { create } from 'zustand';
import { DATA, source, type LiveSnapshot, type SourceStatus } from './data';
import { T, type Key, type Lang } from './i18n';
import { bus } from './lib/bus';
import { layoutPalms } from './lib/layout';

export type Screen = 'landing' | 'detect' | 'twin' | 'control' | 'insights';
export const SCREENS: Screen[] = ['landing', 'detect', 'twin', 'control', 'insights'];

type Valves = Record<number, boolean>;
const closedValves = (): Valves => Object.fromEntries(DATA.valves.map(v => [v.id, false]));

export interface LiveFarm {
  /** per-valve measured flow (L/min), when the ESP32 reports it */
  flows: Record<number, number>;
  mainFlowLpm?: number;
  waterEC_dSm?: number;
  pumpRunning?: boolean;
  zones: Record<number, { moisture?: number; ec?: number }>;
}

export interface AppState {
  screen: Screen;
  prevScreen: Screen;
  lang: Lang;
  valves: Valves;
  smart: boolean;
  flush: boolean;
  editing: boolean;
  /** leaching flush start hour (02:00, or 02:30 after Edit) */
  flushStart: number;
  leak: boolean;
  leakFound: boolean;
  night: boolean;
  selZone: number;
  selPalm: number | null;
  demo: boolean;
  caption: number;
  scanned: boolean;
  built: boolean;
  /** increments every time the twin should (re)play its grow-in animation */
  buildId: number;
  litres: number[];
  toast: boolean;
  sourceStatus: SourceStatus;
  live: LiveFarm;
  /** palms found by the satellite scan; the 3D twin is laid out with this many */
  palmCount: number;
}

const initial = (): Omit<AppState, 'lang' | 'screen' | 'prevScreen' | 'sourceStatus' | 'palmCount'> => ({
  valves: closedValves(),
  smart: false,
  flush: false,
  editing: false,
  flushStart: DATA.flush.start,
  leak: false,
  leakFound: false,
  night: true,
  selZone: 0,
  selPalm: null,
  demo: false,
  caption: 0,
  scanned: false,
  built: false,
  buildId: 0,
  litres: DATA.zones.map(z => z.litres),
  toast: false,
  live: { flows: {}, zones: {} },
});

export const useApp = create<AppState>(() => ({
  screen: 'landing',
  prevScreen: 'landing',
  lang: 'en',
  sourceStatus: 'demo',
  palmCount: DATA.farm.palms,
  ...initial(),
}));

const get = useApp.getState;
const set = useApp.setState;

export const t = (k: Key | string, lang: Lang = get().lang): string =>
  (T[lang] as Record<string, string>)[k] ?? (T.en as Record<string, string>)[k] ?? k;

/** Hook: translation function bound to the current language (re-renders on language change). */
export function useT() {
  const lang = useApp(s => s.lang);
  return (k: Key | string) => t(k, lang);
}

export const isLive = () => get().sourceStatus === 'live';

/* ---------------- actions ---------------- */

export function go(s: Screen) {
  const st = get();
  if (s === st.screen && s !== 'landing') return;
  const patch: Partial<AppState> = { screen: s, prevScreen: st.screen };
  if (s !== 'twin' && s !== 'control') Object.assign(patch, { selPalm: null, selZone: 0 });
  else if (!st.built) Object.assign(patch, { built: true, buildId: st.buildId + 1 });
  set(patch);
  if (s === 'landing') bus.resetGlobe?.();
}

export function toggleLang() {
  set({ lang: get().lang === 'en' ? 'ar' : 'en' });
}

export function setValve(id: number, on: boolean) {
  set({ valves: { ...get().valves, [id]: on } });
  source.setValve(id, on);
}

export function setSmart(on: boolean) {
  set({ smart: on });
}

export function acceptFlush() {
  set({ flush: true });
}

export function undoFlush() {
  set({ flush: false });
}

export function toggleEdit() {
  const editing = !get().editing;
  set({ editing, flushStart: editing ? 2.5 : 2 });
}

/** Called when the satellite scan finishes: the twin is rebuilt with the detected palms. */
export function setPalmCount(n: number) {
  const st = get();
  if (n === st.palmCount || n <= 0) return;
  layoutPalms(n);
  set({ palmCount: n, selPalm: null, ...(st.built ? { buildId: st.buildId + 1 } : {}) });
}

export function setNight(n: boolean) {
  set({ night: n });
}

export function selectPalm(i: number, zone: number) {
  set({ selPalm: i, selZone: zone });
}

export function selectZone(z: number) {
  set({ selPalm: null, selZone: z });
}

export function closeSide() {
  set({ selPalm: null, selZone: 0 });
}

export function triggerLeak() {
  set({ leak: true, toast: true });
}

export function resetAll() {
  const { lang, screen, prevScreen, sourceStatus, buildId, palmCount } = get();
  set({ ...initial(), lang, screen, prevScreen, sourceStatus, buildId, palmCount });
}

/* ---------------- live water accounting ---------------- */

/** Main flow in L/min: measured when live, else the sum of open valve rates (+ residual leak flow). */
export function mainFlow(s: AppState = get()) {
  if (s.sourceStatus === 'live' && s.live.mainFlowLpm != null) return s.live.mainFlowLpm;
  return DATA.valves.reduce((a, v) => a + (s.valves[v.id] ? valveFlow(v.id, s) : 0), 0) + (s.leak && !s.valves[2] ? DATA.sensors.leakResidual : 0);
}

export function valveFlow(id: number, s: AppState = get()) {
  if (!s.valves[id]) return 0;
  if (s.sourceStatus === 'live' && s.live.flows[id] != null) return s.live.flows[id];
  return DATA.valves[id - 1].rate;
}

export function pumpRunning(s: AppState = get()) {
  if (s.sourceStatus === 'live' && s.live.pumpRunning != null) return s.live.pumpRunning;
  return DATA.valves.some(v => s.valves[v.id]);
}

// Litres grow while valves are open and the twin or control screen is showing (as in the prototype).
// Updated twice a second: no per-frame React renders.
let lastTick = performance.now();
setInterval(() => {
  const now = performance.now();
  const dt = Math.min(0.6, (now - lastTick) / 1000);
  lastTick = now;
  const s = get();
  if (s.sourceStatus === 'live') return; // the ESP32 reports litresToday itself
  if (s.screen !== 'twin' && s.screen !== 'control') return;
  if (!DATA.valves.some(v => s.valves[v.id])) return;
  const litres = s.litres.slice();
  DATA.valves.forEach(v => {
    if (s.valves[v.id]) litres[v.zone - 1] += v.rate * dt;
  });
  set({ litres });
}, 500);

/* ---------------- data source wiring ---------------- */

function applySnapshot(snap: LiveSnapshot) {
  const s = get();
  const patch: Partial<AppState> = {};
  const live: LiveFarm = { flows: { ...s.live.flows }, zones: { ...s.live.zones }, mainFlowLpm: s.live.mainFlowLpm, waterEC_dSm: s.live.waterEC_dSm, pumpRunning: s.live.pumpRunning };
  if (snap.valves) {
    const valves = { ...s.valves };
    for (const v of snap.valves) {
      if (!(v.id in valves)) continue;
      valves[v.id] = v.open;
      live.flows[v.id] = v.flowLpm;
    }
    patch.valves = valves;
  }
  if (snap.zones) {
    const litres = s.litres.slice();
    for (const z of snap.zones) {
      const i = DATA.zones.findIndex(d => d.id === z.id);
      if (i < 0) continue;
      if (Number.isFinite(z.litresToday)) litres[i] = z.litresToday;
      live.zones[z.id] = {
        moisture: Number.isFinite(z.soilMoisturePct) ? z.soilMoisturePct : undefined,
        ec: Number.isFinite(z.soilEC_dSm) ? z.soilEC_dSm : undefined,
      };
    }
    patch.litres = litres;
  }
  if (snap.farm) Object.assign(live, snap.farm);
  patch.live = live;
  set(patch);
}

source.onStatus(sourceStatus => set({ sourceStatus }));
source.onSnapshot(applySnapshot);
source.connect();
