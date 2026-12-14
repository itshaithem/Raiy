/* Palms layout, shared by the Detect map and the 3D twin (same numbers as the prototype). */
import { DATA } from '../data';

export const SX = 4.4; // palm spacing along a row
export const RO = 2.6; // row offset either side of a line
export const LG = 11.5; // gap between irrigation lines
export const PX = -80; // main pipe x
export const EX = 79; // line end x
export const PZ = -36; // pump z
export const BX = 83; // boundary half-width
export const BZ = 35; // boundary half-depth
export const lineZ = (l: number) => (l - 3.5) * LG;

let seed = 7;
/** Deterministic PRNG shared with the 3D twin so the farm looks the same every load. */
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export interface Palm {
  i: number;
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

/** 12 rows (2 per irrigation line); the palm count comes from the satellite detection. */
export const ROWS = 12;
export const PALMS: Palm[] = [];
export let palmSpacing = SX;

/** Lay out `count` palms on the twin's 12 rows. Refills PALMS in place and resets the PRNG. */
export function layoutPalms(count: number) {
  seed = 7;
  PALMS.length = 0;
  const base = Math.floor(count / ROWS), extra = count % ROWS;
  // spread the extra palms over the middle rows, as the prototype did (rows 3 and 10 were longer)
  const order = [2, 9, 5, 6, 0, 11, 3, 8, 1, 10, 4, 7];
  const rows = Array.from({ length: ROWS }, () => base);
  for (let k = 0; k < extra; k++) rows[order[k]]++;
  const maxRow = Math.max(...rows);
  palmSpacing = Math.min(SX, (2 * BX - 6) / Math.max(1, maxRow - 1));
  rows.forEach((len, row) => {
    const line = Math.floor(row / 2) + 1;
    const zd = DATA.zones.find(z => z.lines.includes(line))!;
    const zoneRows = rows.filter((_, r) => zd.lines.includes(Math.floor(r / 2) + 1)).reduce((a, b) => a + b, 0);
    for (let c = 0; c < len; c++) {
      const x = (c - (len - 1) / 2) * palmSpacing;
      const zl = lineZ(line);
      const z = zl + (row % 2 ? RO : -RO);
      const j = rnd();
      PALMS.push({
        i: PALMS.length,
        id: 'P-' + String(PALMS.length + 1).padStart(3, '0'),
        row,
        line,
        zone: zd.id,
        x,
        z,
        h: 3.4 + rnd() * 1.4,
        litres: Math.round((zd.litres / zoneRows) * (0.85 + j * 0.3)),
        moist: +(zd.moisture + (rnd() - 0.5) * 5).toFixed(0),
        ec: +(zd.ec + (rnd() - 0.5) * 0.8).toFixed(1),
        health: Math.round(zd.health + (rnd() - 0.5) * 10),
      });
    }
  });
}
layoutPalms(DATA.farm.palms);
