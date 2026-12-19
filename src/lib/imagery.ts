/* Real satellite imagery + palm detection, shared by the Detect map and the 3D twin. */
import { SATELLITE } from '../data';
import { detectPalms, type Detection } from './palmDetect';

export const SZ = SATELLITE.size;
export const mppAt = (z: number) => SATELLITE.metresPerPixel18 * 2 ** (18 - z);

export interface Level {
  z: number;
  img: HTMLImageElement;
  ready: boolean;
  failed: boolean;
  /** the same image with a feathered round edge, for blending into coarser levels */
  soft: HTMLCanvasElement | null;
}

const listeners = new Set<() => void>();
const notify = () => listeners.forEach(f => f());
/** Subscribe to imagery / detection progress. Returns an unsubscribe function. */
export function onImagery(f: () => void) {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
}

export let detection: Detection | null = null;
/** the detector's own result, kept for "Reset to detected" and to frame the map while editing */
let original: Detection | null = null;
/** bumps every time the palm layout changes (detected, edited, reset) */
export let detRev = 0;
/** true when the farmer has moved, added or removed palms */
export let palmsEdited = false;
/** 'pending' until the zoom-18 image is in; 'failed' if it could not load or no palms were found */
export let detectionState: 'pending' | 'ready' | 'failed' = 'pending';

function feather(img: HTMLImageElement) {
  const c = document.createElement('canvas');
  c.width = c.height = SZ;
  const g = c.getContext('2d')!;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'destination-in';
  const gr = g.createRadialGradient(SZ / 2, SZ / 2, SZ * 0.3, SZ / 2, SZ / 2, SZ * 0.5);
  gr.addColorStop(0, 'rgba(0,0,0,1)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, SZ, SZ);
  return c;
}

function runDetection(img: HTMLImageElement) {
  try {
    const d = detectPalms(img, { mpp: SATELLITE.metresPerPixel18, searchHalf: [110, 90] });
    if (d.palms.length < 12) throw new Error('too few palms');
    original = clone(d);
    detection = d;
    detectionState = 'ready';
    loadEdits();
    detRev++;
    console.info(`[Raiy] ${d.palms.length} palms detected on ${d.areaHa.toFixed(2)} ha in ${d.ms.toFixed(0)} ms`);
  } catch (e) {
    detectionState = 'failed';
    console.error('[Raiy] palm detection failed', e);
  }
}

function load(L: Level, attempt = 0) {
  const img = new Image();
  L.img = img;
  img.onload = () => {
    L.soft = feather(img);
    L.ready = true;
    L.failed = false;
    if (L.z === 18) runDetection(img);
    notify();
  };
  img.onerror = () => {
    if (attempt < 2) {
      setTimeout(() => load(L, attempt + 1), 800 * (attempt + 1));
      return;
    }
    L.failed = true;
    if (L.z === 18) detectionState = 'failed';
    notify();
  };
  img.src = SATELLITE.src(L.z) + (attempt ? `?r=${attempt}` : '');
}

export const LEVELS: Level[] = SATELLITE.levels.map(z => {
  const L: Level = { z, img: new Image(), ready: false, failed: false, soft: null };
  load(L);
  return L;
});

export const level = (z: number) => LEVELS.find(l => l.z === z);
/** 0..1 share of imagery levels loaded (or given up on) */
export const imageryProgress = () => LEVELS.filter(l => l.ready || l.failed).length / LEVELS.length;
export const imageryFailed = () => LEVELS.some(l => l.failed);

/** Try the failed levels again (the Retry button). */
export function retryImagery() {
  if (level(18)?.failed) detectionState = 'pending';
  LEVELS.filter(l => l.failed).forEach(l => {
    l.failed = false;
    load(l, 0);
  });
  notify();
}

/* ------------------------------------------------------------------
   Palm editing: move, add or remove palms before building the farm.
   Edits are saved in this browser (localStorage) and survive a reload.
   ------------------------------------------------------------------ */
const KEY = 'raiy.palms.v1';
const clone = (d: Detection): Detection => ({ ...d, box: { ...d.box }, palms: d.palms.map(p => ({ ...p })) });

/** the box the map is framed on: the detected farm, so the view does not jump while editing */
export const frameBox = () => (original ?? detection)?.box ?? null;

function refreshBox() {
  if (!detection || !original) return;
  const o = original.box, pad = 3.3;
  const xs = detection.palms.map(p => p.x), ys = detection.palms.map(p => p.y);
  // the detected boundary, grown if palms are placed outside it
  detection.box = {
    x0: Math.min(o.x0, Math.min(...xs) - pad),
    y0: Math.min(o.y0, Math.min(...ys) - pad),
    x1: Math.max(o.x1, Math.max(...xs) + pad),
    y1: Math.max(o.y1, Math.max(...ys) + pad),
  };
  const b = detection.box;
  detection.areaHa = ((b.x1 - b.x0) * (b.y1 - b.y0)) / 1e4;
}

function saveEdits() {
  try {
    if (palmsEdited && detection) localStorage.setItem(KEY, JSON.stringify(detection.palms.map(p => [+p.x.toFixed(2), +p.y.toFixed(2), +p.v.toFixed(3)])));
    else localStorage.removeItem(KEY);
  } catch {
    /* private mode: edits just are not kept */
  }
}

function loadEdits() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw || !detection) return;
    const list = JSON.parse(raw) as number[][];
    if (!Array.isArray(list) || list.length < 1) return;
    detection.palms = list.map(([x, y, v]) => ({ x, y, v: v ?? 0.7 }));
    palmsEdited = true;
    refreshBox();
  } catch {
    /* ignore a broken save */
  }
}

function changed() {
  palmsEdited = true;
  refreshBox();
  saveEdits();
  detRev++;
  notify();
}

/** Move palm i while dragging (no rebuild until commitPalms). */
export function movePalm(i: number, x: number, y: number) {
  const p = detection?.palms[i];
  if (!p) return;
  p.x = x;
  p.y = y;
}

/** Finish a drag: the farm layout, 3D twin and plans follow. */
export function commitPalms() {
  if (detection) changed();
}

export function addPalm(x: number, y: number) {
  if (!detection) return -1;
  detection.palms.push({ x, y, v: 0.7 });
  changed();
  return detection.palms.length - 1;
}

export function removePalm(i: number) {
  if (!detection || !detection.palms[i] || detection.palms.length <= 1) return;
  detection.palms.splice(i, 1);
  changed();
}

/** Back to exactly what the satellite scan found. */
export function resetPalms() {
  if (!original) return;
  detection = clone(original);
  palmsEdited = false;
  saveEdits();
  detRev++;
  notify();
}
