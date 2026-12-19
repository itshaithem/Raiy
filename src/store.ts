import { create } from 'zustand';
import { DATA, source, type LiveSnapshot, type SourceStatus } from './data';
import { T, type Key, type Lang } from './i18n';
import { bus } from './lib/bus';
import { applyDetection, isRealFarm, PALMS } from './lib/layout';
import { detection, detectionState, detRev, onImagery } from './lib/imagery';

export type Screen = 'landing' | 'detect' | 'twin' | 'control' | 'insights' | 'hardware';
/** the five story steps shown in the top bar (Hardware is a separate page) */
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
  /** line valve whose detail card is open */
  selValve: number | null;
  /** timed runs: valve id → time (ms) it closes by itself */
  timers: Record<number, number>;
  /** AI planner: is the plan drawer open, its goal, and the plan applied to tonight's schedule */
  aiOpen: boolean;
  aiGoal: 'save' | 'balanced' | 'yield';
  aiPlan: null | { zone: number; start: number; end: number; litres: number }[];
  demo: boolean;
  /** the AI-thinking overlay (demo, before the Hardware page) */
  thinking: boolean;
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
  /** bumps when the farm layout changes (real farm applied) so the twin rebuilds */
  layoutRev: number;
  /** one small valve per palm (index = palm index), true = open */
  palmValves: boolean[];
  /** commands sent to the ESP32 and not yet confirmed: key 'v3' (line valve) or 'p41' (palm valve) */
  pending: Record<string, boolean>;
  /** app-level message: errors and notices */
  banner: null | { kind: 'error' | 'info'; key: string };
  /** 3D "Move palms" mode: palms can be picked up and dropped elsewhere */
  moveMode: boolean;
  /** true when the last rebuild came from an edit: palms appear at once, no grow-in */
  layoutFromEdit: boolean;
}

const allOpen = () => PALMS.map(() => true);
type Kept = 'lang' | 'screen' | 'prevScreen' | 'sourceStatus' | 'palmCount' | 'layoutRev' | 'banner' | 'moveMode' | 'layoutFromEdit';
const initial = (): Omit<AppState, Kept> => ({
  palmValves: allOpen(),
  pending: {},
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
  selValve: null,
  timers: {},
  aiOpen: false,
  aiGoal: 'balanced',
  aiPlan: null,
  demo: false,
  thinking: false,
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
  palmCount: PALMS.length,
  layoutRev: 0,
  banner: null,
  moveMode: false,
  layoutFromEdit: false,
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
  if (s !== 'twin' && s !== 'control') Object.assign(patch, { selPalm: null, selZone: 0, selValve: null, moveMode: false });
  else if (!st.built) Object.assign(patch, { built: true, buildId: st.buildId + 1 });
  set(patch);
  if (s === 'landing') bus.resetGlobe?.();
}

export function toggleLang() {
  set({ lang: get().lang === 'en' ? 'ar' : 'en' });
}

/* With live hardware a switch shows "Opening…/Closing…" until the ESP32 confirms;
   no confirmation within 6 s → it stays as it was and an error is shown. */
const CONFIRM_MS = 6000;
function awaitConfirm(key: string, on: boolean, confirmed: () => boolean) {
  set({ pending: { ...get().pending, [key]: on } });
  setTimeout(() => {
    const p = get().pending;
    if (!(key in p)) return;
    const rest = { ...p };
    delete rest[key];
    set({ pending: rest, ...(confirmed() ? {} : { banner: { kind: 'error' as const, key: 'cmdFailed' } }) });
  }, CONFIRM_MS);
}

export function setValve(id: number, on: boolean) {
  if (isLive()) {
    source.setValve(id, on);
    awaitConfirm('v' + id, on, () => get().valves[id] === on);
    return;
  }
  set({ valves: { ...get().valves, [id]: on } });
}

export function setPalmValve(i: number, on: boolean) {
  if (isLive()) {
    source.setPalmValve(i + 1, on);
    awaitConfirm('p' + i, on, () => get().palmValves[i] === on);
    return;
  }
  const pv = get().palmValves.slice();
  pv[i] = on;
  set({ palmValves: pv });
}

/** Open or close every palm valve on one irrigation line. */
export function setLinePalms(line: number, on: boolean) {
  const pv = get().palmValves.slice();
  PALMS.forEach(p => {
    if (p.line === line && pv[p.i] !== on) {
      pv[p.i] = on;
      if (isLive()) source.setPalmValve(p.i + 1, on);
    }
  });
  if (!isLive()) set({ palmValves: pv });
}

/** open palm valves / palms on a line */
export function linePalms(line: number, s: AppState = get()) {
  let open = 0, all = 0;
  for (const p of PALMS) if (p.line === line) {
    all++;
    if (s.palmValves[p.i] !== false) open++;
  }
  return { open, all };
}

export function openAiPlan(on = true) {
  set({ aiOpen: on });
}

export function setAiGoal(g: AppState['aiGoal']) {
  set({ aiGoal: g });
}

/** Apply the planner's runs to tonight's schedule (Smart mode switches on). */
export function applyAiPlan(runs: NonNullable<AppState['aiPlan']>) {
  set({ aiPlan: runs, smart: true, aiOpen: false, banner: { kind: 'info', key: 'aiApplied' } });
}

export function clearAiPlan() {
  set({ aiPlan: null });
}

export function setMoveMode(on: boolean) {
  set({ moveMode: on, ...(on ? { selPalm: null, selZone: 0, selValve: null } : {}) });
}

export function setBanner(b: AppState['banner']) {
  set({ banner: b });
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

export function setNight(n: boolean) {
  set({ night: n });
}

export function selectPalm(i: number, zone: number) {
  set({ selPalm: i, selZone: zone, selValve: null });
}

export function selectZone(z: number) {
  set({ selPalm: null, selZone: z, selValve: null });
}

/** Open the detail card of line valve V1–V6. */
export function selectValve(id: number) {
  set({ selValve: id, selPalm: null, selZone: DATA.valves[id - 1].zone });
}

export function closeSide() {
  set({ selPalm: null, selZone: 0, selValve: null });
}

/* ---------- timed runs: open a line valve for N minutes, then it closes itself ---------- */
export function startTimedRun(id: number, minutes: number) {
  if (!get().valves[id]) setValve(id, true);
  set({ timers: { ...get().timers, [id]: Date.now() + minutes * 60000 } });
}

export function cancelTimedRun(id: number) {
  const timers = { ...get().timers };
  delete timers[id];
  set({ timers });
}

setInterval(() => {
  const { timers } = get();
  const now = Date.now();
  for (const [k, end] of Object.entries(timers)) {
    if (end <= now) {
      cancelTimedRun(+k);
      setValve(+k, false);
    }
  }
}, 1000);

export function triggerLeak() {
  set({ leak: true, toast: true });
}

export function resetAll() {
  const { lang, screen, prevScreen, sourceStatus, buildId, palmCount, layoutRev, banner } = get();
  set({ ...initial(), lang, screen, prevScreen, sourceStatus, buildId, palmCount, layoutRev, banner });
}

/* ---------------- live water accounting ---------------- */

/** Main flow in L/min: measured when live, else the sum of open valve rates (+ residual leak flow). */
export function mainFlow(s: AppState = get()) {
  if (s.sourceStatus === 'live' && s.live.mainFlowLpm != null) return s.live.mainFlowLpm;
  return DATA.valves.reduce((a, v) => a + (s.valves[v.id] ? valveFlow(v.id, s) : 0), 0) + (s.leak && !s.valves[2] ? DATA.sensors.leakResidual : 0);
}

/** Line valve flow: its rate × the share of palm valves open on that line (measured when live). */
export function valveFlow(id: number, s: AppState = get()) {
  if (!s.valves[id]) return 0;
  if (s.sourceStatus === 'live' && s.live.flows[id] != null) return s.live.flows[id];
  const { open, all } = linePalms(DATA.valves[id - 1].line, s);
  return DATA.valves[id - 1].rate * (all ? open / all : 1);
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
    if (s.valves[v.id]) litres[v.zone - 1] += valveFlow(v.id, s) * dt;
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
  if (snap.palms) {
    const pv = s.palmValves.slice();
    for (const p of snap.palms) if (p.id >= 1 && p.id <= pv.length) pv[p.id - 1] = p.open;
    patch.palmValves = pv;
  }
  if (snap.farm) Object.assign(live, snap.farm);
  patch.live = live;
  // clear pending commands the hardware has now confirmed
  const pending = { ...s.pending };
  for (const k of Object.keys(pending)) {
    const id = +k.slice(1);
    const now = k[0] === 'v' ? (patch.valves ?? s.valves)[id] : (patch.palmValves ?? s.palmValves)[id];
    if (now === pending[k]) delete pending[k];
  }
  patch.pending = pending;
  set(patch);
}

/* ---------------- the real farm ---------------- */
// As soon as palms are detected on the satellite image, the twin is laid out from them.
let appliedRev = -1;
function syncFarm() {
  // first detection, and again after every palm edit (move / add / remove / reset)
  if (detectionState === 'ready' && detection && (!isRealFarm || detRev !== appliedRev)) {
    const fromEdit = isRealFarm; // the farm was already real: this is a palm edit
    appliedRev = detRev;
    applyDetection(detection);
    const st = get();
    set({
      palmCount: PALMS.length,
      layoutRev: st.layoutRev + 1,
      layoutFromEdit: fromEdit,
      palmValves: allOpen(),
      selPalm: null,
      // the first real layout replays the grow-in; edits just swap the farm in place
      ...(st.built && !fromEdit ? { buildId: st.buildId + 1 } : {}),
    });
  }
}
onImagery(syncFarm);
syncFarm();

source.onStatus(sourceStatus => set({ sourceStatus }));
source.onSnapshot(applySnapshot);
source.connect();
