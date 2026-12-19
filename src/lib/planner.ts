/**
 * Raiy AI planner — decides tonight's watering, zone by zone.
 *
 * An explainable agronomy model (no black box), so a farmer can see why:
 *  1. Crop water need per palm = ET₀ (from the weather forecast) × Kc (date palm) × shaded area,
 *     divided by drip efficiency.
 *  2. Adjusted per zone for soil moisture (vs a 28–32% target band), root-zone salinity
 *     (extra leaching water, FAO-29 leaching requirement), and palm stress.
 *  3. Only palms whose own valve is open are counted.
 *  4. Runs are packed into the cool night window (22:00–06:00, least evaporation) without
 *     exceeding the pump: the driest / saltiest zones go first.
 * The goal (save water / balanced / best yield) scales the targets.
 */
import { DATA } from '../data';
import { PALMS } from './layout';
import type { AppState } from '../store';

export type Goal = 'save' | 'balanced' | 'yield';

/** Demo forecast for Liwa (a typical summer day). A live version would read a weather API. */
export const FORECAST = { tMax: 44, tMin: 31, humidity: 28, windKmh: 12, et0: 9.8 };

const KC = 0.9; // date palm crop coefficient
const SHADED_M2 = 3.2; // effective wetted / shaded area per palm (calibrated to the farm's smart week: ~37 L/palm/day)
const EFFICIENCY = 0.9; // drip / bubbler efficiency
export const PALM_LPH = 32; // bubbler flow per palm (L/h)
export const PUMP_LPH = 7200; // pump capacity (L/h) → ~225 palms at once
const MOIST_TARGET = 30; // % volumetric
const EC_THRESHOLD = 4; // dS/m: date palm yield starts dropping above this
const NIGHT = [22, 30]; // 22:00 → 06:00 next day (hours, 24+ = after midnight)
const GOAL_K: Record<Goal, number> = { save: 0.88, balanced: 1, yield: 1.1 };
const MANUAL_L_PER_PALM = 54; // the farm's old fixed schedule

export interface Reason {
  key: string;
  /** percentage change this factor makes to the zone's water */
  pct: number;
  value?: string;
}

export interface ZonePlan {
  zone: number;
  status: string;
  palms: number;
  skipped: number;
  litresPerPalm: number;
  litres: number;
  start: number;
  end: number;
  minutes: number;
  priority: number;
  leach: boolean;
  reasons: Reason[];
}

export interface Plan {
  goal: Goal;
  needPerPalm: number;
  zones: ZonePlan[];
  totalLitres: number;
  manualLitres: number;
  savedPct: number;
  finishAt: number;
  peakPct: number;
  /** pump load in % for each 10-minute slot of the night */
  load: number[];
  leachingFraction: number;
}

export function makePlan(s: AppState, goal: Goal): Plan {
  const needPerPalm = (FORECAST.et0 * KC * SHADED_M2) / EFFICIENCY; // litres / palm / day
  // FAO-29 leaching requirement for the well water: LR = ECw / (5·ECe − ECw)
  const ecw = s.sourceStatus === 'live' && s.live.waterEC_dSm != null ? s.live.waterEC_dSm : DATA.sensors.waterEC;
  const lr = ecw / (5 * EC_THRESHOLD - ecw);

  const zones: ZonePlan[] = DATA.zones.map(z => {
    const live = s.sourceStatus === 'live' ? s.live.zones[z.id] : undefined;
    const moist = live?.moisture ?? z.moisture;
    const ec = live?.ec ?? z.ec;
    const palms = PALMS.filter(p => p.zone === z.id);
    const open = palms.filter(p => s.palmValves[p.i] !== false).length;
    const reasons: Reason[] = [{ key: 'rHeat', pct: Math.round((FORECAST.et0 / 7 - 1) * 100), value: `ET₀ ${FORECAST.et0} mm` }];
    let k = 1;
    const dm = MOIST_TARGET - moist;
    if (Math.abs(dm) >= 1) {
      const pct = dm > 0 ? dm * 2.2 : dm * 3;
      k *= 1 + pct / 100;
      reasons.push({ key: dm > 0 ? 'rDry' : 'rWet', pct: Math.round(pct), value: `${moist}%` });
    }
    const leach = ec > EC_THRESHOLD;
    if (leach) {
      const pct = lr * 100 * (ec > 6 ? 1.4 : 1);
      k *= 1 + pct / 100;
      reasons.push({ key: 'rSalt', pct: Math.round(pct), value: `${ec} dS/m` });
    }
    if (z.health < 80) {
      k *= 1.06;
      reasons.push({ key: 'rStress', pct: 6, value: `${z.health}/100` });
    }
    if (goal !== 'balanced') reasons.push({ key: goal === 'save' ? 'rGoalSave' : 'rGoalYield', pct: Math.round((GOAL_K[goal] - 1) * 100) });
    if (open < palms.length) reasons.push({ key: 'rSkipped', pct: -Math.round((1 - open / Math.max(1, palms.length)) * 100), value: `${palms.length - open}` });
    const litresPerPalm = needPerPalm * k * GOAL_K[goal];
    const priority = Math.max(0, dm) * 2 + Math.max(0, ec - EC_THRESHOLD) * 3 + (100 - z.health) / 10;
    return {
      zone: z.id,
      status: z.status,
      palms: open,
      skipped: palms.length - open,
      litresPerPalm,
      litres: litresPerPalm * open,
      start: 0,
      end: 0,
      minutes: (litresPerPalm / PALM_LPH) * 60,
      priority,
      leach,
      reasons,
    };
  });

  // pack into the night window under the pump limit, highest priority first (10-minute slots)
  const SLOT = 1 / 6;
  const slots = Math.round((NIGHT[1] - NIGHT[0]) / SLOT);
  const used = new Array(slots).fill(0); // palms running per slot
  const cap = PUMP_LPH / PALM_LPH;
  for (const z of zones.slice().sort((a, b) => b.priority - a.priority)) {
    const need = Math.max(1, Math.ceil(z.minutes / 10));
    let at = 0;
    while (at + need <= slots && used.slice(at, at + need).some(u => u + z.palms > cap)) at++;
    if (at + need > slots) at = Math.max(0, slots - need); // tight night: overlap the end
    for (let i = at; i < at + need && i < slots; i++) used[i] += z.palms;
    z.start = NIGHT[0] + at * SLOT;
    z.end = z.start + need * SLOT;
  }
  const totalLitres = zones.reduce((a, z) => a + z.litres, 0);
  const manualLitres = MANUAL_L_PER_PALM * PALMS.length;
  const load = used.map(u => Math.round((u / cap) * 100));
  return {
    goal,
    needPerPalm,
    zones: zones.sort((a, b) => a.start - b.start),
    totalLitres,
    manualLitres,
    savedPct: Math.round((1 - totalLitres / manualLitres) * 100),
    finishAt: Math.max(...zones.map(z => z.end)),
    peakPct: Math.max(...load),
    load,
    leachingFraction: lr,
  };
}
