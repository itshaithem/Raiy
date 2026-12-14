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
    detection = d;
    detectionState = 'ready';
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
