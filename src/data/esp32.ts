/**
 * Live source: ESP32 sensor readings over WebSocket or MQTT-over-WebSocket.
 *
 * Configure in `.env` (see `.env.example`):
 *   VITE_ESP32_PROTOCOL = ws | mqtt
 *   VITE_ESP32_URL      = ws://192.168.4.1:81   or   wss://broker.example.com:8884/mqtt
 *   VITE_MQTT_STATE_TOPIC / VITE_MQTT_CMD_TOPIC / VITE_MQTT_USERNAME / VITE_MQTT_PASSWORD (mqtt only)
 *
 * Incoming message (JSON, every part optional):
 *   {
 *     "valves": [{ "id": 1, "open": true, "flowLpm": 6.1 }],
 *     "zones":  [{ "id": 1, "soilMoisturePct": 31, "soilEC_dSm": 3.1, "litresToday": 4620 }],
 *     "farm":   { "mainFlowLpm": 12.3, "waterEC_dSm": 2.9, "pumpRunning": true }
 *   }
 *   (optional) "palms": [{ "id": 52, "open": false }]   palm valves, palm number 1-based
 * Outgoing commands:
 *   { "cmd": "valve", "id": 1, "open": true }           line valve V1–V6
 *   { "cmd": "palmValve", "id": 52, "open": false }     the small valve at palm P-052
 *
 * While not connected the status stays "demo" or "connecting" and the app keeps running on mock data.
 */
import type { FarmData, LiveSnapshot, SourceStatus } from './types';
import { DATA } from './mock';
import { Emitter, type DataSource } from './source';

type Protocol = 'ws' | 'mqtt';

export interface Esp32Config {
  url: string;
  protocol: Protocol;
  stateTopic: string;
  cmdTopic: string;
  username?: string;
  password?: string;
}

export function esp32ConfigFromEnv(): Esp32Config | null {
  const env = import.meta.env;
  const url = (env.VITE_ESP32_URL as string | undefined)?.trim();
  if (!url) return null;
  return {
    url,
    protocol: (env.VITE_ESP32_PROTOCOL as string) === 'mqtt' ? 'mqtt' : 'ws',
    stateTopic: (env.VITE_MQTT_STATE_TOPIC as string) || 'raiy/farm/state',
    cmdTopic: (env.VITE_MQTT_CMD_TOPIC as string) || 'raiy/farm/cmd',
    username: (env.VITE_MQTT_USERNAME as string) || undefined,
    password: (env.VITE_MQTT_PASSWORD as string) || undefined,
  };
}

/** Accepts only well-formed parts of a message; anything else is ignored. */
export function parseSnapshot(raw: unknown): LiveSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const m = raw as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
  const out: LiveSnapshot = {};
  if (Array.isArray(m.valves)) {
    out.valves = m.valves.flatMap(v => {
      const id = num(v?.id);
      return id != null && typeof v?.open === 'boolean' ? [{ id, open: v.open, flowLpm: num(v.flowLpm) ?? 0 }] : [];
    });
  }
  if (Array.isArray(m.zones)) {
    out.zones = m.zones.flatMap(z => {
      const id = num(z?.id);
      if (id == null) return [];
      return [{ id, soilMoisturePct: num(z.soilMoisturePct) ?? NaN, soilEC_dSm: num(z.soilEC_dSm) ?? NaN, litresToday: num(z.litresToday) ?? NaN }];
    });
  }
  if (Array.isArray(m.palms)) {
    out.palms = m.palms.flatMap(p => {
      const id = num(p?.id);
      return id != null && typeof p?.open === 'boolean' ? [{ id, open: p.open }] : [];
    });
  }
  if (m.farm && typeof m.farm === 'object') {
    const f = m.farm as Record<string, unknown>;
    out.farm = {};
    if (num(f.mainFlowLpm) != null) out.farm.mainFlowLpm = num(f.mainFlowLpm);
    if (num(f.waterEC_dSm) != null) out.farm.waterEC_dSm = num(f.waterEC_dSm);
    if (typeof f.pumpRunning === 'boolean') out.farm.pumpRunning = f.pumpRunning;
  }
  return out.valves || out.zones || out.farm || out.palms ? out : null;
}

interface Transport {
  send(msg: object): void;
  close(): void;
}

export class Esp32Source implements DataSource {
  readonly kind = 'esp32' as const;
  readonly farm: FarmData = DATA;
  private status = new Emitter<SourceStatus>();
  private snaps = new Emitter<LiveSnapshot>();
  private current: SourceStatus = 'demo';
  private transport: Transport | null = null;
  private retry = 0;
  private retryTimer = 0;
  private stopped = true;
  private staleTimer = 0;

  constructor(private cfg: Esp32Config) {}

  connect() {
    this.stopped = false;
    this.open();
  }

  disconnect() {
    this.stopped = true;
    clearTimeout(this.retryTimer);
    clearTimeout(this.staleTimer);
    this.transport?.close();
    this.transport = null;
    this.setStatus('demo');
  }

  onStatus(cb: (s: SourceStatus) => void) {
    cb(this.current);
    return this.status.on(cb);
  }

  onSnapshot(cb: (s: LiveSnapshot) => void) {
    return this.snaps.on(cb);
  }

  setValve(id: number, open: boolean) {
    if (this.current === 'live') this.transport?.send({ cmd: 'valve', id, open });
  }

  setPalmValve(id: number, open: boolean) {
    if (this.current === 'live') this.transport?.send({ cmd: 'palmValve', id, open });
  }

  private setStatus(s: SourceStatus) {
    if (s === this.current) return;
    this.current = s;
    this.status.emit(s);
  }

  private handle(text: string) {
    let snap: LiveSnapshot | null = null;
    try {
      snap = parseSnapshot(JSON.parse(text));
    } catch {
      return;
    }
    if (!snap) return;
    this.retry = 0;
    this.setStatus('live');
    this.snaps.emit(snap);
    // No reading for 15 s: treat the board as gone and fall back to demo data.
    clearTimeout(this.staleTimer);
    this.staleTimer = window.setTimeout(() => this.setStatus('connecting'), 15000);
  }

  private lost() {
    this.transport = null;
    clearTimeout(this.staleTimer);
    if (this.stopped) return;
    this.setStatus('connecting');
    const wait = Math.min(30000, 1000 * 2 ** this.retry++);
    this.retryTimer = window.setTimeout(() => this.open(), wait);
  }

  private open() {
    this.setStatus('connecting');
    if (this.cfg.protocol === 'mqtt') void this.openMqtt();
    else this.openWs();
  }

  private openWs() {
    let ws: WebSocket;
    try {
      ws = new WebSocket(this.cfg.url);
    } catch {
      this.lost();
      return;
    }
    ws.onmessage = e => typeof e.data === 'string' && this.handle(e.data);
    ws.onclose = () => this.lost();
    ws.onerror = () => ws.close();
    this.transport = {
      send: msg => ws.readyState === WebSocket.OPEN && ws.send(JSON.stringify(msg)),
      close: () => {
        ws.onclose = null;
        ws.close();
      },
    };
  }

  private async openMqtt() {
    const { default: mqtt } = await import('mqtt');
    if (this.stopped) return;
    const client = mqtt.connect(this.cfg.url, {
      username: this.cfg.username,
      password: this.cfg.password,
      reconnectPeriod: 0, // we handle retries ourselves
      connectTimeout: 8000,
    });
    client.on('connect', () => client.subscribe(this.cfg.stateTopic));
    client.on('message', (_topic, payload) => this.handle(payload.toString()));
    client.on('close', () => this.lost());
    client.on('error', () => client.end(true));
    this.transport = {
      send: msg => client.connected && client.publish(this.cfg.cmdTopic, JSON.stringify(msg)),
      close: () => {
        client.removeAllListeners('close');
        client.end(true);
      },
    };
  }
}
