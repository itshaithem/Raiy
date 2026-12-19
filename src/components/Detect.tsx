import { useEffect, useRef, useState } from 'react';
import { DATA, PLACES, SATELLITE, STC } from '../data';
import { clamp, easeInOutCubic, reducedMotion } from '../lib/util';
import { bus } from '../lib/bus';
import { addPalm, commitPalms, detection, detectionState, frameBox, imageryFailed, imageryProgress, LEVELS, movePalm, mppAt, onImagery, palmsEdited, removePalm, resetPalms, retryImagery, SZ } from '../lib/imagery';
import { go, useApp, useT } from '../store';
import { startThinking } from '../lib/thinking';
import { stopDemo } from '../demo';

/* Web Mercator offset (metres, x east / y south) of a place from the farm. */
function placeMetres(lat: number, lon: number): [number, number] {
  const k = 2 ** 18 * 256;
  const X = (lo: number) => ((lo + 180) / 360) * k;
  const Y = (la: number) => {
    const r = (la * Math.PI) / 180;
    return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * k;
  };
  const [cla, clo] = SATELLITE.center;
  return [(X(lon) - X(clo)) * SATELLITE.metresPerPixel18, (Y(lat) - Y(cla)) * SATELLITE.metresPerPixel18];
}
const PM = Object.fromEntries(Object.entries(PLACES).map(([k, p]) => [k, placeMetres(p.lat, p.lon)])) as Record<keyof typeof PLACES, [number, number]>;

/* Smooth visibility window on a log scale of metres-per-pixel. */
const win = (m: number, lo: number, hi: number) => {
  const l = Math.log(m), a = Math.log(lo), b = Math.log(hi), f = 0.35;
  return clamp((l - a) / f, 0, 1) * clamp((b - l) / f, 0, 1);
};
const hash = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const ZOOM_MS = 4400;
const SCAN_MS = 5200;

export function Detect() {
  const t = useT();
  const screen = useApp(s => s.screen);
  const prev = useApp(s => s.prevScreen);
  const lang = useApp(s => s.lang);
  const [q, setQ] = useState(t('q'));
  const [msg, setMsg] = useState<'' | 'scanning' | 'scanned' | 'locSim' | 'searchDemo' | 'noPalms'>('');
  const [progress, setProgress] = useState(imageryProgress());
  const [failed, setFailed] = useState(imageryFailed());
  const [moved, setMoved] = useState(false);
  /* palm editing (before building the farm) */
  const [editing, setEditing] = useState(false);
  const [sel, setSel] = useState<number | null>(null);
  const [edited, setEdited] = useState(palmsEdited);
  const editRef = useRef({ on: false, sel: null as number | null, drag: -1 });
  const [scanning, setScanning] = useState(false);
  const [done, setDone] = useState(false);
  const [ndviOn, setNdviOn] = useState(false);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const counters = useRef<Record<string, HTMLElement | null>>({});
  const api = useRef<{ enter(zoom: boolean): void; scan(): void; ndvi(on: boolean): void; reset(): void } | null>(null);

  useEffect(() => setQ(t('q')), [lang]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    editRef.current.on = editing;
    if (!editing) {
      editRef.current.sel = null;
      setSel(null);
    }
  }, [editing]);
  // leaving the screen ends edit mode
  useEffect(() => {
    if (screen !== 'detect') setEditing(false);
  }, [screen]);

  useEffect(() => {
    const cv = cvRef.current!, cx = cv.getContext('2d')!;
    const rm = reducedMotion();
    let W = 0, H = 0, dpr = 1, raf = 0;
    let zoomT: number | null = null; // zoom from space running since…
    let scanT: number | null = null;
    let pendingScan = false;
    let isDone = false, ndvi = 0, ndviT = 0;
    let bg: HTMLCanvasElement | null = null, bgKey = '', shade: HTMLCanvasElement | null = null, ndviC: HTMLCanvasElement | null = null, ndviKey = '';
    /* user pan / zoom on the farm view (after landing): scale and offset in device px */
    const view = { k: 1, vx: 0, vy: 0 };
    let interacting = 0;
    const viewKey = () => `${view.k.toFixed(4)},${view.vx.toFixed(1)},${view.vy.toFixed(1)}`;

    const box = () => detection?.box ?? { x0: -105, y0: -80, x1: 105, y1: 80 };
    const bw = () => box().x1 - box().x0, bh = () => box().y1 - box().y0;
    // the view is framed on the detected farm, so it stays put while palms are edited
    const fbox = () => frameBox() ?? box();
    const mid = (): [number, number] => [(fbox().x0 + fbox().x1) / 2, (fbox().y0 + fbox().y1) / 2];
    /* the farm fits the free area right of the panel (valves sit on its west edge) */
    const pads = () => (innerWidth > 900 ? [400 * dpr, 48 * dpr] : [24 * dpr, 24 * dpr]);
    /** device px per metre in the final farm view */
    const sc = () => {
      const [l, r] = pads();
      const f = fbox();
      return Math.min((0.9 * (W - l - r)) / (f.x1 - f.x0), (0.6 * H) / (f.y1 - f.y0));
    };
    const C = () => {
      const [l, r] = pads();
      return [l + (W - l - r) / 2, H * 0.56];
    };
    /** metres → screen at a given metres-per-pixel (the zoom from space ignores the user view) */
    const toV = (x: number, y: number, mpp: number, v = { k: 1, vx: 0, vy: 0 }) => {
      const [ox, oy] = C(), [mx, my] = mid();
      return [ox + ((x - mx) * v.k) / mpp + v.vx, oy + ((y - my) * v.k) / mpp + v.vy];
    };
    const toS = (x: number, y: number) => toV(x, y, 1 / sc(), view);
    const lineY = (l: number) => box().y0 + (l - 0.5) * (bh() / 6);
    const lineOf = (y: number) => clamp(Math.floor((y - box().y0) / (bh() / 6)) + 1, 1, 6);
    const setC = (k: string, v: string | number) => {
      const el = counters.current[k];
      if (el) el.textContent = String(v);
    };

    const rs = () => {
      dpr = Math.min(devicePixelRatio, 2);
      W = cv.width = cv.clientWidth * dpr;
      H = cv.height = cv.clientHeight * dpr;
      bg = shade = ndviC = null;
    };

    /* real imagery at any scale: coarsest covering level, then finer ones feathered on top */
    function drawImagery(g: CanvasRenderingContext2D, mppIn: number, v = { k: 1, vx: 0, vy: 0 }) {
      g.fillStyle = '#0f1a24';
      g.fillRect(0, 0, W, H);
      const mpp = mppIn / v.k;
      const [ix, iy] = toV(0, 0, mppIn, v); // image centre on screen
      const need = Math.max(Math.hypot(ix, iy), Math.hypot(W - ix, iy), Math.hypot(ix, H - iy), Math.hypot(W - ix, H - iy));
      let base = LEVELS[0];
      for (const L of LEVELS) if (L.ready && (SZ / 2) * (mppAt(L.z) / mpp) >= need) base = L;
      for (const L of LEVELS) {
        if (L.z < base.z || !L.ready) continue;
        const size = SZ * (mppAt(L.z) / mpp);
        if (L !== base && size < 48) break;
        g.drawImage(L === base ? L.img : L.soft!, ix - size / 2, iy - size / 2, size, size);
      }
    }
    function makeShade() {
      shade = document.createElement('canvas');
      shade.width = W;
      shade.height = H;
      const g = shade.getContext('2d')!;
      g.fillStyle = 'rgba(20,17,13,.32)';
      g.fillRect(0, 0, W, H);
      const v = g.createRadialGradient(W * 0.6, H * 0.55, Math.min(W, H) * 0.2, W * 0.6, H * 0.55, Math.max(W, H) * 0.75);
      v.addColorStop(0, 'rgba(20,17,13,0)');
      v.addColorStop(1, 'rgba(20,17,13,.85)');
      g.fillStyle = v;
      g.fillRect(0, 0, W, H);
    }
    const readyKey = () => LEVELS.map(l => +l.ready).join('') + (detection ? 'd' : '') + viewKey();
    function makeBg() {
      if (!bg) {
        bg = document.createElement('canvas');
        bg.width = W;
        bg.height = H;
      }
      const g = bg.getContext('2d')!;
      drawImagery(g, 1 / sc(), view);
      g.drawImage(shade!, 0, 0);
      bgKey = readyKey();
    }

    /* health layer from the detected crowns: zone by irrigation line, weak crowns read as stressed */
    function makeNdvi() {
      ndviC = document.createElement('canvas');
      ndviC.width = W;
      ndviC.height = H;
      const g = ndviC.getContext('2d')!;
      const s = sc() * view.k;
      ndviKey = viewKey() + (interacting ? 'i' : '');
      g.filter = interacting ? 'none' : `blur(${5 * dpr}px)`; // the blur is too slow to redo while dragging
      (detection?.palms ?? []).forEach((p, i) => {
        const z = DATA.zones.find(zz => zz.lines.includes(lineOf(p.y)))!;
        let col = STC[z.status];
        const health = z.health + (hash(i) - 0.5) * 10;
        if (z.status === 'healthy' && (health < 84 || p.v < 0.42)) col = STC.stressed;
        if (z.id === 4 && health > 78) col = STC.healthy;
        const [px, py] = toS(p.x, p.y);
        g.fillStyle = col;
        g.globalAlpha = 0.75;
        g.beginPath();
        g.arc(px, py, Math.max(4 * dpr, 4 * s), 0, 7);
        g.fill();
      });
      // dry patch
      const [dx, dy] = toS(box().x0 + bw() * 0.71, lineY(4)); // s already includes the user zoom
      g.fillStyle = STC.salt;
      g.globalAlpha = 0.6;
      g.beginPath();
      g.ellipse(dx, dy, bw() * 0.12 * s, (bh() / 10) * s, 0, 0, 7);
      g.fill();
    }

    /* place names during the zoom from space */
    function drawLabels(mpp: number, tm: number) {
      const ar = useApp.getState().lang === 'ar';
      const fam = (isAr: boolean) => (isAr ? '"IBM Plex Sans Arabic", Tahoma' : 'Manrope');
      const text = (s: string, x: number, y: number, a: number, w: number, px: number, col = '#E9D8B4', align: CanvasTextAlign = 'center', isAr = ar) => {
        cx.globalAlpha = a;
        cx.font = `${w} ${px * dpr}px ${fam(isAr)}, sans-serif`;
        cx.textAlign = align;
        cx.lineJoin = 'round';
        cx.lineWidth = 4 * dpr;
        cx.strokeStyle = 'rgba(20,17,13,.8)';
        cx.strokeText(s, x, y);
        cx.fillStyle = col;
        cx.fillText(s, x, y);
      };
      const dot = (x: number, y: number, a: number, col: string, r = 4) => {
        cx.globalAlpha = a;
        cx.fillStyle = col;
        cx.shadowColor = col;
        cx.shadowBlur = 10 * dpr;
        cx.beginPath();
        cx.arc(x, y, r * dpr, 0, 7);
        cx.fill();
        cx.shadowBlur = 0;
      };
      const name = (p: { en: string; ar: string }) => (ar ? p.ar : p.en);
      // country
      let a = win(mpp, 520, 1e6);
      if (a > 0.01) {
        const [x, y] = toV(...PM.uae, mpp);
        text(name(PLACES.uae), x, y - 6 * dpr, a, 800, 26);
        text(ar ? PLACES.uae.en : PLACES.uae.ar, x, y + 22 * dpr, a * 0.9, 600, 16, '#E3B04B', 'center', !ar);
      }
      a = win(mpp, 90, 2600);
      if (a > 0.01) {
        const [x, y] = toV(...PM.abuDhabi, mpp);
        dot(x, y, a, '#E3B04B', 3.5);
        text(name(PLACES.abuDhabi), x + (ar ? -10 : 10) * dpr, y + 5 * dpr, a, 700, 14, '#E9D8B4', ar ? 'right' : 'left');
      }
      a = win(mpp, 45, 480);
      if (a > 0.01) {
        const [x, y] = toV(...PM.dhafra, mpp);
        text(ar ? name(PLACES.dhafra) : name(PLACES.dhafra).toUpperCase(), x, y, a * 0.9, 700, 13);
      }
      a = win(mpp, 4, 260);
      if (a > 0.01) {
        const [x, y] = toV(...PM.liwa, mpp);
        text(name(PLACES.liwa), x, y - 26 * dpr, a, 800, 18);
      }
      // the farm pin
      a = win(mpp, 1.2, 600);
      if (a > 0.01) {
        const [x, y] = toV(...mid(), mpp);
        const ph = rm ? 0 : (tm / 700) % 1;
        cx.globalAlpha = a * (1 - ph);
        cx.strokeStyle = '#2BC4D0';
        cx.lineWidth = 2 * dpr;
        cx.beginPath();
        cx.arc(x, y, (8 + ph * 22) * dpr, 0, 7);
        cx.stroke();
        dot(x, y, a, '#2BC4D0', 5);
        text(ar ? 'مزرعتك' : 'Your farm', x, y + 30 * dpr, a, 800, 14, '#2BC4D0');
      }
      cx.globalAlpha = 1;
      cx.textAlign = 'start';
    }

    function frame(tm: number) {
      if (!W) rs();
      if (!shade) makeShade();
      if (interacting && tm - interacting > 220) interacting = 0;
      const s = sc() * view.k;

      // 1. zoom from space down to the farm
      if (zoomT != null) {
        const k = clamp((tm - zoomT - 700) / (ZOOM_MS - 700), 0, 1);
        const e = easeInOutCubic(k);
        const m0 = 2.6e6 / W, m1 = 1 / sc();
        const mpp = Math.exp(Math.log(m0) + (Math.log(m1) - Math.log(m0)) * e);
        drawImagery(cx, mpp);
        cx.drawImage(shade!, 0, 0);
        drawLabels(mpp, tm);
        if (k >= 1) zoomT = null;
        raf = useApp.getState().screen === 'detect' ? requestAnimationFrame(frame) : 0;
        return;
      }

      // 2. the farm, with the scan on top
      if (!bg || readyKey() !== bgKey) makeBg();
      cx.drawImage(bg!, 0, 0);
      if (pendingScan && detection) {
        pendingScan = false;
        isDone = false;
        scanT = tm;
      } else if (pendingScan && detectionState === 'failed') {
        pendingScan = false;
        setScanning(false);
        setMsg('noPalms');
      }
      const st = scanT != null ? clamp((tm - scanT) / (rm ? 1500 : SCAN_MS), 0, 1) : isDone ? 1 : 0;
      const palms = detection?.palms ?? [];
      const b = box();

      ndvi += (ndviT - ndvi) * (rm ? 1 : 0.08);
      if (ndvi > 0.01 && detection) {
        if (!ndviC || ndviKey !== viewKey() + (interacting ? 'i' : '')) makeNdvi();
        cx.globalAlpha = ndvi * 0.85;
        cx.drawImage(ndviC!, 0, 0);
        cx.globalAlpha = 1;
      }

      // A (0 → .58): palms detected one by one as the scan line passes
      const pa = isDone ? 1 : clamp(st / 0.58, 0, 1);
      // B (.58 → .78): boundary traced around what was found
      const pb = isDone ? 1 : clamp((st - 0.58) / 0.2, 0, 1);
      // C (.74 → .92): irrigation lines, valves and pump
      const nl = isDone ? 6 : Math.floor(clamp((st - 0.74) / 0.18, 0, 1) * 6 + 0.0001);
      // D (.9 → 1): zones
      const nz = isDone || st >= 1 ? 4 : Math.floor(clamp((st - 0.9) / 0.1, 0, 1) * 4);

      for (let l = 1; l <= nl; l++) {
        const [a, yy] = toS(b.x0, lineY(l)), [c2] = toS(b.x1 - 3, 0);
        cx.strokeStyle = 'rgba(43,196,208,.75)';
        cx.lineWidth = 1.4 * dpr;
        cx.setLineDash([4 * dpr, 4 * dpr]);
        cx.beginPath();
        cx.moveTo(a, yy);
        cx.lineTo(c2, yy);
        cx.stroke();
        cx.setLineDash([]);
      }
      if (nl > 0) {
        const [a, yb] = toS(b.x0, b.y0 - 4), [, y6] = toS(0, lineY(6));
        cx.strokeStyle = 'rgba(43,196,208,.9)';
        cx.lineWidth = 2.2 * dpr;
        cx.beginPath();
        cx.moveTo(a - 5 * s, yb);
        cx.lineTo(a, yb);
        cx.lineTo(a, y6);
        cx.stroke();
        cx.fillStyle = '#d9ccb0';
        cx.fillRect(a - 7.2 * s, yb - 1.8 * s, 4.4 * s, 3.6 * s);
      }

      // palms
      let cnt = 0;
      if (st > 0 || isDone) {
        const [, top] = toS(0, b.y0), [, bot] = toS(0, b.y1);
        const sy = top + (bot - top) * pa;
        const r = Math.max(1.8 * dpr, 0.8 * s);
        const ed = editRef.current;
        palms.forEach((p, i) => {
          if (!ed.on || (i !== ed.sel && i !== ed.drag)) return;
          const [px, py] = toS(p.x, p.y);
          cx.strokeStyle = '#ffffff';
          cx.lineWidth = 2 * dpr;
          cx.beginPath();
          cx.arc(px, py, r + 6 * dpr, 0, 7);
          cx.stroke();
          cx.fillStyle = 'rgba(227,176,75,.25)';
          cx.beginPath();
          cx.arc(px, py, r + 6 * dpr, 0, 7);
          cx.fill();
        });
        for (const p of palms) {
          const [px, py] = toS(p.x, p.y);
          if (py > sy) continue;
          cnt++;
          if (ed.on) {
            // in edit mode every palm shows a soft ring: it can be picked up
            cx.strokeStyle = 'rgba(233,216,180,.45)';
            cx.lineWidth = 1 * dpr;
            cx.beginPath();
            cx.arc(px, py, r + 3 * dpr, 0, 7);
            cx.stroke();
          }
          const age = pa >= 1 ? 9 : ((sy - py) / (bot - top)) * 8;
          cx.fillStyle = 'rgba(227,176,75,.95)';
          cx.beginPath();
          cx.arc(px, py, r, 0, 7);
          cx.fill();
          if (age < 1) {
            cx.strokeStyle = `rgba(43,196,208,${1 - age})`;
            cx.lineWidth = 1.3 * dpr;
            cx.beginPath();
            cx.arc(px, py, r + age * 3 * s, 0, 7);
            cx.stroke();
          }
        }
        if (pa < 1) {
          const g = cx.createLinearGradient(0, sy - 40 * dpr, 0, sy + 4 * dpr);
          g.addColorStop(0, 'rgba(43,196,208,0)');
          g.addColorStop(1, 'rgba(43,196,208,.35)');
          cx.fillStyle = g;
          cx.fillRect(0, sy - 40 * dpr, W, 44 * dpr);
          cx.fillStyle = '#2BC4D0';
          cx.shadowColor = '#2BC4D0';
          cx.shadowBlur = 18 * dpr;
          cx.fillRect(0, sy - 1 * dpr, W, 2 * dpr);
          cx.shadowBlur = 0;
        }
      }

      // valves on top of the lines
      for (let l = 1; l <= nl; l++) {
        const [vx, vy] = toS(b.x0, lineY(l));
        const rr = Math.max(7 * dpr, 2.6 * s);
        cx.fillStyle = '#14110D';
        cx.strokeStyle = '#E3B04B';
        cx.lineWidth = 1.6 * dpr;
        cx.beginPath();
        cx.arc(vx, vy, rr, 0, 7);
        cx.fill();
        cx.stroke();
        cx.fillStyle = '#E3B04B';
        cx.font = `800 ${Math.round(rr * 0.95)}px Manrope, sans-serif`;
        cx.textAlign = 'center';
        cx.textBaseline = 'middle';
        cx.fillText('V' + l, vx, vy + 0.5);
        cx.textAlign = 'start';
        cx.textBaseline = 'alphabetic';
      }

      // boundary, traced only after the palms are counted
      const area = detection?.areaHa ?? 0;
      if (pb > 0) {
        const [a, bb] = toS(b.x0, b.y0), [c2, d2] = toS(b.x1, b.y1);
        const per = 2 * (c2 - a + (d2 - bb));
        cx.strokeStyle = '#E3B04B';
        cx.lineWidth = 2.4 * dpr;
        cx.shadowColor = '#E3B04B';
        cx.shadowBlur = 12 * dpr;
        cx.setLineDash([per * pb, per]);
        cx.strokeRect(a, bb, c2 - a, d2 - bb);
        cx.setLineDash([]);
        cx.shadowBlur = 0;
        if (pb >= 1) {
          cx.fillStyle = '#E3B04B';
          cx.font = `700 ${12 * dpr}px Manrope`;
          cx.fillText(`${area.toFixed(1)} ha · ${Math.round(bw())} × ${Math.round(bh())} m`, a + 4 * dpr, bb - 8 * dpr);
        }
      }

      if (scanT != null || isDone) {
        setC('palms', isDone ? palms.length : cnt);
        setC('area', (area * pb).toFixed(1) + ' ha');
        setC('lines', nl);
        setC('valves', nl);
        setC('pumps', nl > 0 ? 1 : 0);
        setC('zones', nz);
      }
      if (scanT != null && st >= 1) {
        scanT = null;
        isDone = true;
        useApp.setState({ scanned: true });
        setDone(true);
        setScanning(false);
        setMsg('scanned');
      }
      raf = useApp.getState().screen === 'detect' ? requestAnimationFrame(frame) : 0;
    }

    const onResize = () => {
      if (useApp.getState().screen !== 'detect') return;
      rs();
      if (!raf) frame(performance.now());
    };
    addEventListener('resize', onResize);
    const onData = () => {
      bg = null;
      ndviC = null;
    };
    const offData = onImagery(() => {
      onData();
      setEdited(palmsEdited);
      const n = detection?.palms.length ?? 0;
      if (editRef.current.sel != null && editRef.current.sel >= n) {
        editRef.current.sel = null;
        setSel(null);
      }
      setProgress(imageryProgress());
      setFailed(imageryFailed());
    });

    /* pan and zoom the real farm view: wheel / pinch-zoom, drag, double-click to reset */
    const ready = () => zoomT == null;
    const changed = () => {
      interacting = performance.now();
      setMoved(view.k !== 1 || view.vx !== 0 || view.vy !== 0);
    };
    const onWheel = (e: WheelEvent) => {
      if (!ready()) return;
      e.preventDefault();
      const r = cv.getBoundingClientRect();
      const px = (e.clientX - r.left) * dpr, py = (e.clientY - r.top) * dpr;
      const k1 = clamp(view.k * Math.exp(-e.deltaY * 0.0015), 0.5, 6);
      const f = k1 / view.k;
      const [ox, oy] = C();
      // keep the point under the cursor fixed
      view.vx = px - ox - (px - ox - view.vx) * f;
      view.vy = py - oy - (py - oy - view.vy) * f;
      view.k = k1;
      changed();
    };
    let drag: null | { x: number; y: number; vx: number; vy: number } = null;
    /* palm editing: pick up a palm and drop it elsewhere, double-click to add, Delete to remove */
    let palmDrag: null | { i: number; x: number; y: number; moved: boolean } = null;
    const devPt = (e: MouseEvent): [number, number] => {
      const r = cv.getBoundingClientRect();
      return [(e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr];
    };
    const toM = (px: number, py: number): [number, number] => {
      const [ox, oy] = C(), [mx, my] = mid(), k = sc() * view.k;
      return [mx + (px - ox - view.vx) / k, my + (py - oy - view.vy) / k];
    };
    const hitPalm = (px: number, py: number) => {
      let best = -1, bd = (14 * dpr) ** 2;
      (detection?.palms ?? []).forEach((p, i) => {
        const [x, y] = toS(p.x, p.y), d = (x - px) ** 2 + (y - py) ** 2;
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      return best;
    };
    const editable = () => editRef.current.on && isDone && ready();
    const select = (i: number | null) => {
      editRef.current.sel = i;
      setSel(i);
    };
    const onDown = (e: PointerEvent) => {
      if (!ready()) return;
      if (editable()) {
        const [px, py] = devPt(e);
        const i = hitPalm(px, py);
        if (i >= 0) {
          palmDrag = { i, x: e.clientX, y: e.clientY, moved: false };
          editRef.current.drag = i;
          select(i);
          cv.setPointerCapture(e.pointerId);
          cv.style.cursor = 'grabbing';
          return;
        }
      }
      drag = { x: e.clientX, y: e.clientY, vx: view.vx, vy: view.vy };
      cv.setPointerCapture(e.pointerId);
      cv.style.cursor = 'grabbing';
    };
    const onMove = (e: PointerEvent) => {
      if (palmDrag) {
        if (!palmDrag.moved && Math.hypot(e.clientX - palmDrag.x, e.clientY - palmDrag.y) < 3) return;
        palmDrag.moved = true;
        const [mx, my] = toM(...devPt(e));
        movePalm(palmDrag.i, mx, my);
        interacting = performance.now();
        return;
      }
      if (!drag) {
        if (editable()) cv.style.cursor = hitPalm(...devPt(e)) >= 0 ? 'move' : 'grab';
        return;
      }
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 3 && editRef.current.sel != null) select(null);
      view.vx = drag.vx + (e.clientX - drag.x) * dpr;
      view.vy = drag.vy + (e.clientY - drag.y) * dpr;
      changed();
    };
    const onUp = () => {
      if (palmDrag) {
        if (palmDrag.moved) commitPalms();
        palmDrag = null;
        editRef.current.drag = -1;
      }
      drag = null;
      cv.style.cursor = 'grab';
    };
    const resetView = () => {
      view.k = 1;
      view.vx = view.vy = 0;
      changed();
    };
    const onDbl = (e: MouseEvent) => {
      if (editable()) {
        const [px, py] = devPt(e);
        if (hitPalm(px, py) >= 0) return;
        select(addPalm(...toM(px, py)));
        return;
      }
      resetView();
    };
    const onKey = (e: KeyboardEvent) => {
      if (!editable() || editRef.current.sel == null) return;
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        removePalm(editRef.current.sel);
        select(null);
      } else if (e.key === 'Escape') select(null);
    };
    addEventListener('keydown', onKey);
    cv.style.cursor = 'grab';
    cv.style.touchAction = 'none';
    cv.addEventListener('wheel', onWheel, { passive: false });
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp);
    cv.addEventListener('dblclick', onDbl);
    bus.resetMapView = resetView;

    api.current = {
      enter(zoom) {
        rs();
        view.k = 1;
        view.vx = view.vy = 0;
        setMoved(false);
        zoomT = zoom && !rm ? performance.now() : null;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(frame);
      },
      scan() {
        if (scanT != null || pendingScan) return;
        // starts as soon as the zoom has landed and the detector has run
        pendingScan = true;
        isDone = false;
        setMsg('scanning');
        setScanning(true);
        setDone(false);
      },
      ndvi(on) {
        ndviT = on ? 1 : 0;
      },
      reset() {
        scanT = null;
        pendingScan = false;
        isDone = false;
        ndvi = ndviT = 0;
        useApp.setState({ scanned: false });
        ['palms', 'lines', 'zones', 'valves', 'pumps'].forEach(k => setC(k, 0));
        setC('area', '0.0 ha');
        setDone(false);
        setScanning(false);
        setMsg('');
        setNdviOn(false);
      },
    };
    bus.scan = () => api.current?.scan();
    bus.resetMap = () => api.current?.reset();
    bus.setNdvi = on => {
      setNdviOn(on);
      api.current?.ndvi(on);
    };
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', onResize);
      offData();
      cv.removeEventListener('wheel', onWheel);
      cv.removeEventListener('pointerdown', onDown);
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerup', onUp);
      cv.removeEventListener('pointercancel', onUp);
      cv.removeEventListener('dblclick', onDbl);
      removeEventListener('keydown', onKey);
      bus.resetMapView = null;
      bus.scan = bus.resetMap = bus.setNdvi = null;
    };
  }, []);

  useEffect(() => {
    if (screen !== 'detect') return;
    api.current?.enter(prev === 'landing');
  }, [screen]); // eslint-disable-line react-hooks/exhaustive-deps

  const scan = () => {
    stopDemo();
    api.current?.scan();
    // the demo has one real farm: say so when someone searches for another place
    const query = q.trim().toLowerCase();
    if (query && !/liwa|ليوا|dhafra|ظفرة/.test(query)) setTimeout(() => setMsg('searchDemo'), 50);
  };
  const useLoc = () => {
    stopDemo();
    setQ(t('q'));
    setMsg('locSim');
    setTimeout(() => api.current?.scan(), 600);
  };
  const toggleNdvi = () => {
    const on = !ndviOn;
    setNdviOn(on);
    api.current?.ndvi(on);
  };
  const C = (k: string) => (el: HTMLElement | null) => {
    counters.current[k] = el;
  };

  return (
    <section className={'screen' + (screen === 'detect' ? ' on' : '')} id="s-detect">
      <div id="mapwrap">
        <canvas id="map" ref={cvRef} />
      </div>
      <div className="attrib">{SATELLITE.attribution}</div>
      {progress < 1 && !failed && (
        <div className="loadchip" role="status">
          <span className="spin" aria-hidden="true" />
          {t('loadingSat')} <b className="num">{Math.round(progress * 100)}%</b>
        </div>
      )}
      {screen === 'detect' && (
        <div className="maphint">
          <span className="hint">{editing ? t('editHint') : t('mapHint')}</span>
          {moved && <button className="btn ghost sm" onClick={() => bus.resetMapView?.()}>{t('resetView')}</button>}
        </div>
      )}
      <div className="dpanel">
        <div className="panel" style={{ display: 'grid', gap: 12 }}>
          <div className="eyebrow">{t('step2')}</div>
          <label className="search">
            <span aria-hidden="true" style={{ color: 'var(--gold)' }}>⌕</span>
            <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && scan()} aria-label="Farm location" />
          </label>
          <div className="row2">
            <button className="btn green sm" disabled={scanning} onClick={scan}>{t('scan')}</button>
            <button className="btn ghost sm" onClick={useLoc}>{t('useLoc')}</button>
          </div>
          <div className="scanmsg" role="status">{msg ? t(msg) : ''}</div>
          {failed && (
            <div className="errrow" role="alert">
              <span>{t('satFailed')}</span>
              <button className="btn ghost sm" onClick={retryImagery}>{t('retry')}</button>
            </div>
          )}
        </div>
        <div className="panel" style={{ display: 'grid', gap: 12 }}>
          <div className="counters">
            <div className="counter"><div className="eyebrow">{t('palmsDet')}</div><b className="num w" ref={C('palms')}>0</b></div>
            <div className="counter"><div className="eyebrow">{t('area')}</div><b className="num" ref={C('area')}>0.0 ha</b></div>
            <div className="counter"><div className="eyebrow">{t('linesL')}</div><b className="num" ref={C('lines')}>0</b></div>
            <div className="counter"><div className="eyebrow">{t('zonesL')}</div><b className="num" ref={C('zones')}>0</b></div>
            <div className="counter"><div className="eyebrow">{t('valvesC')}</div><b className="num" ref={C('valves')} style={{ color: 'var(--gold)' }}>0</b></div>
            <div className="counter"><div className="eyebrow">{t('pumpsC')}</div><b className="num" ref={C('pumps')}>0</b></div>
          </div>
          <hr className="hl" style={{ margin: '2px 0' }} />
          <div className="tg">
            <span style={{ fontWeight: 700 }}>{t('ndvi')}</span>
            <button className="sw goldsw" role="switch" aria-checked={ndviOn} aria-label={t('ndvi')} onClick={toggleNdvi} />
          </div>
          <div className="ndvi-key">
            <span className="chip c-healthy">{t('healthy')}</span>
            <span className="chip c-stressed">{t('stressed')}</span>
            <span className="chip c-salt">{t('salt')}</span>
          </div>
          <div className={'editbox' + (editing ? ' on' : '')}>
            <div className="tg">
              <div>
                <b>{t('editPalms')}</b>
                <div className="pvn">{editing ? t('editHint') : t('editSub')}</div>
              </div>
              <button className="sw goldsw" role="switch" aria-checked={editing} aria-label={t('editPalms')} disabled={!done} onClick={() => { stopDemo(); setEditing(e => !e); }} />
            </div>
            {editing && (
              <div className="linectl">
                <button className="btn ghost sm" disabled={sel == null} onClick={() => { if (sel != null) { removePalm(sel); setSel(null); editRef.current.sel = null; } }}>{t('removePalm')}</button>
                <button className="btn ghost sm" disabled={!edited} onClick={() => { resetPalms(); setSel(null); editRef.current.sel = null; }}>{t('resetPalms')}</button>
              </div>
            )}
            {edited && !editing && <div className="pvn" style={{ color: 'var(--gold)' }}>{t('editedNote')}</div>}
          </div>
          <button className="btn gold" disabled={!done} onClick={async () => { stopDemo(); setEditing(false); if (await startThinking()) go('twin'); }}>
            {t('build')}
          </button>
        </div>
      </div>
    </section>
  );
}
