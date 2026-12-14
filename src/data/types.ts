export type ZoneStatus = 'healthy' | 'stressed' | 'salt';

export interface Zone {
  id: number;
  status: ZoneStatus;
  lines: number[];
  rate: number;
  litres: number;
  moisture: number;
  ec: number;
  health: number;
  /** [startHour, endHour] irrigation windows on the 24-hour dial */
  sched: [number, number][];
}

export interface Valve {
  id: number;
  line: number;
  zone: number;
  /** L/min when open */
  rate: number;
}

export interface Alert {
  id: 'leak' | 'salt' | 'dawn';
  level: 'crit' | 'warn';
  line?: number;
  zone?: number;
}

export interface FarmData {
  farm: { name: string; location: string; lat: number; lon: number; areaHa: number; palms: number; lines: number; zones: number };
  rows: number[];
  zones: Zone[];
  valves: Valve[];
  sensors: { waterEC: number; targetToday: number; leakResidual: number };
  flush: { zone: number; start: number; end: number };
  kpis: { savedPct: number; litresSaved: number; salinityDelta: number; leaks: number };
  weekly: { days: string[]; daysAr: string[]; manual: number[]; smart: number[] };
  salinity: { safeMax: number; z: number[][] };
  alerts: Alert[];
}

/* ---------- Live readings (ESP32 / any live source) ---------- */

export interface ValveReading {
  id: number;
  open: boolean;
  flowLpm: number;
}

export interface ZoneReading {
  id: number;
  soilMoisturePct: number;
  soilEC_dSm: number;
  litresToday: number;
}

export interface FarmReading {
  mainFlowLpm: number;
  waterEC_dSm: number;
  pumpRunning: boolean;
}

/** One snapshot from a live source. Every part is optional: a source may report only what it has. */
export interface PalmValveReading {
  /** palm number, 1-based (P-001 = 1) */
  id: number;
  open: boolean;
}

export interface LiveSnapshot {
  valves?: ValveReading[];
  palms?: PalmValveReading[];
  zones?: ZoneReading[];
  farm?: Partial<FarmReading>;
}

export type SourceStatus = 'demo' | 'connecting' | 'live';
