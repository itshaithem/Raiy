/* Farm layout shared by the Detect map and the 3D twin.
   By default it is the prototype's 12-row grid. Once palms are detected on the satellite
   image, applyDetection() rebuilds it from the REAL palm positions and farm boundary,
   scaled so the farm is 166 units wide in the twin (1 unit ≈ 1.27 m on the 210 m farm). */
import { DATA, SATELLITE } from '../data';
import type { Detection } from './palmDetect';

export const TWIN_W = 166;
export const SX = 4.4; // palm spacing along a grid row (fallback layout)
export const RO = 2.6; // grid row offset either side of a line (fallback layout)
// These are live bindings: they change when the real farm is applied.
export let BX = 83; // boundary half-width
export let BZ = 35; // boundary half-depth
export let LG = 11.5; // gap between irrigation lines
export let PX = -80; // main pipe x
export let EX = 79; // line end x
export let PZ = -36; // pump z
export const lineZ = (l: number) => (l - 3.5) * LG;

let seed = 7;
/** Deterministic PRNG shared with the 3D twin so the farm looks the same every load. */
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export interface Palm {
  i: number;
  /** index of this palm in the satellite detection (to save a move back to it); -1 = grid fallback */
  src: number;
  id: string;
  row: number;
  line: number;
  zone: number;
  x: number;
  z: number;
  h: number;
  litres: number;
  moist: number;
  ec: number;
  health: number;
}

export const ROWS = 12;
export const PALMS: Palm[] = [];

/** Real satellite ground under the twin, in twin units (null = plain desert). */
export let GROUND: null | { metresToUnits: number; imageCentre: [number, number] } = null;
/** true once the twin follows the real detected farm */
export let isRealFarm = false;
/** twin units → metres on the satellite image (for moving a palm in 3D); null on the grid fallback */
export let toMetres: null | ((x: number, z: number) => [number, number]) = null;

function finish(points: { x: number; z: number; src?: number }[]) {
  seed = 7;
  PALMS.length = 0;
  const lineOfZ = (z: number) => Math.max(1, Math.min(6, Math.floor((z + BZ) / LG) + 1));
  const zoneOf = (line: number) => DATA.zones.find(z => z.lines.includes(line))!;
  const perZone: Record<number, number> = {};
  points.forEach(p => {
    const zid = zoneOf(lineOfZ(p.z)).id;
    perZone[zid] = (perZone[zid] || 0) + 1;
  });
  // west → east, north → south, so the grow-in animation sweeps across the farm
  points.forEach(p => {
    const line = lineOfZ(p.z);
    const zd = zoneOf(line);
    const j = rnd();
    PALMS.push({
      i: PALMS.length,
      src: p.src ?? -1,
      id: 'P-' + String(PALMS.length + 1).padStart(3, '0'),
      row: 2 * (line - 1) + (p.z > lineZ(line) ? 1 : 0),
      line,
      zone: zd.id,
      x: p.x,
      z: p.z,
      h: 3.4 + rnd() * 1.4,
      litres: Math.round((zd.litres / perZone[zd.id]) * (0.85 + j * 0.3)),
      moist: +(zd.moisture + (rnd() - 0.5) * 5).toFixed(0),
      ec: +(zd.ec + (rnd() - 0.5) * 0.8).toFixed(1),
      health: Math.round(zd.health + (rnd() - 0.5) * 10),
    });
  });
}

function setBox(halfW: number, halfD: number) {
  BX = halfW;
  BZ = halfD;
  LG = (2 * BZ) / 6;
  PX = -BX + 3;
  EX = BX - 4;
  PZ = -BZ - 1;
}

/** Fallback: the prototype's 12-row grid with `count` palms. */
export function layoutPalms(count: number) {
  setBox(83, 35);
  GROUND = null;
  isRealFarm = false;
  toMetres = null;
  const base = Math.floor(count / ROWS), extra = count % ROWS;
  const order = [2, 9, 5, 6, 0, 11, 3, 8, 1, 10, 4, 7];
  const rows = Array.from({ length: ROWS }, () => base);
  for (let k = 0; k < extra; k++) rows[order[k]]++;
  const sp = Math.min(SX, (2 * BX - 6) / Math.max(1, Math.max(...rows) - 1));
  const pts: { x: number; z: number }[] = [];
  rows.forEach((len, row) => {
    const line = Math.floor(row / 2) + 1;
    for (let c = 0; c < len; c++) pts.push({ x: (c - (len - 1) / 2) * sp, z: lineZ(line) + (row % 2 ? RO : -RO) });
  });
  finish(pts);
}

/** The real farm: palms where the satellite found them, boundary from the detection. */
export function applyDetection(det: Detection) {
  const { x0, x1, y0, y1 } = det.box;
  const k = TWIN_W / (x1 - x0);
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  setBox(TWIN_W / 2, ((y1 - y0) * k) / 2);
  GROUND = { metresToUnits: k, imageCentre: [-mx * k, -my * k] };
  isRealFarm = true;
  toMetres = (x, z) => [x / k + mx, z / k + my];
  const pts = det.palms.map((p, src) => ({ x: (p.x - mx) * k, z: (p.y - my) * k, src }));
  pts.sort((a, b) => a.x - b.x || a.z - b.z);
  finish(pts);
}

/** metres per image pixel at zoom 18 (for the ground texture size) */
export const MPP18 = SATELLITE.metresPerPixel18;

layoutPalms(DATA.farm.palms);
