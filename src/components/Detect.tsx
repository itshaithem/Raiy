import { useEffect, useRef, useState } from 'react';
import { DATA, SATELLITE, STC } from '../data';
import { BX, BZ, EX, lineZ, PALMS, PX, PZ } from '../lib/layout';
import { clamp, reducedMotion } from '../lib/util';
import { bus } from '../lib/bus';
import { go, useApp, useT } from '../store';
import { stopDemo } from '../demo';

/* The real satellite image (Esri World Imagery) loads once; until then (or if it fails) the
   prototype's drawn desert is used. */
const sat = new Image();
let satReady = false;
const satListeners = new Set<() => void>();
sat.onload = () => {
  satReady = true;
  satListeners.forEach(f => f());
};
sat.src = SATELLITE.src;

export function Detect() {
  const t = useT();
  const screen = useApp(s => s.screen);
  const prev = useApp(s => s.prevScreen);
  const lang = useApp(s => s.lang);
  const [q, setQ] = useState(t('q'));
  const [msg, setMsg] = useState<'' | 'scanning' | 'scanned' | 'locSim'>('');
  const [scanning, setScanning] = useState(false);
  const [done, setDone] = useState(false);
  const [ndviOn, setNdviOn] = useState(false);
  const [satOk, setSatOk] = useState(satReady);
  const wrapRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const counters = useRef<Record<string, HTMLElement | null>>({});
  const api = useRef<{ enter(): void; scan(): void; ndvi(on: boolean): void; reset(): void } | null>(null);

  useEffect(() => setQ(t('q')), [lang]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const f = () => setSatOk(true);
    if (satReady) f();
    satListeners.add(f);
    return () => {
      satListeners.delete(f);
    };
  }, []);

  useEffect(() => {
    const cv = cvRef.current!, cx = cv.getContext('2d')!;
    let W = 0, H = 0, dpr = 1, raf = 0, scanT: number | null = null, isDone = false, ndvi = 0, ndviT = 0;
    let bg: HTMLCanvasElement | null = null, ndviC: HTMLCanvasElement | null = null, bgSat = false;
    const rm = reducedMotion();
    const sc = () => Math.min(W * 0.0041, H * 0.0064);
    const rs = () => {
      dpr = Math.min(devicePixelRatio, 2);
      W = cv.width = cv.clientWidth * dpr;
      H = cv.height = cv.clientHeight * dpr;
      bg = null;
      ndviC = null;
    };
    const C = () => [W * (innerWidth > 900 ? 0.6 : 0.5), H * 0.56];
    const toS = (x: number, z: number) => {
      const [ox, oy] = C(), s = sc();
      return [ox + x * s, oy + z * s];
    };
    const setC = (k: string, v: string | number) => {
      const el = counters.current[k];
      if (el) el.textContent = String(v);
    };

    function makeBg() {
      bg = document.createElement('canvas');
      bg.width = W;
      bg.height = H;
      const g = bg.getContext('2d')!;
      g.fillStyle = '#8f7350';
      g.fillRect(0, 0, W, H);
      let sd = 3;
      const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const s = sc();
      bgSat = satReady;
      if (satReady) {
        // 1 farm unit = 1 metre. Centre the image's farm pixel on the farm overlay.
        const k = SATELLITE.metresPerPixel * s;
        const [ox, oy] = C();
        g.drawImage(sat, ox - SATELLITE.center[0] * k, oy - SATELLITE.center[1] * k, SATELLITE.size * k, SATELLITE.size * k);
      } else {
        for (let i = 0; i < 46; i++) {
          const y = r() * H, a = r() * 0.12 + 0.04;
          g.strokeStyle = `rgba(${r() > 0.5 ? '214,180,128' : '92,70,44'},${a})`;
          g.lineWidth = (r() * 40 + 10) * dpr;
          g.beginPath();
          g.moveTo(-50, y);
          for (let x = 0; x <= W + 100; x += 60 * dpr) g.lineTo(x, y + Math.sin(x / (180 * dpr) + i) * 30 * dpr);
          g.stroke();
        }
        const im = g.getImageData(0, 0, W, H), d = im.data;
        for (let i = 0; i < d.length; i += 4) {
          const n = (r() - 0.5) * 26;
          d[i] += n;
          d[i + 1] += n;
          d[i + 2] += n;
        }
        g.putImageData(im, 0, 0);
        // road
        g.strokeStyle = 'rgba(60,55,50,.8)';
        g.lineWidth = 7 * dpr;
        g.beginPath();
        g.moveTo(0, H * 0.18);
        g.bezierCurveTo(W * 0.4, H * 0.12, W * 0.6, H * 0.26, W, H * 0.2);
        g.stroke();
        // neighbour farms
        const nb = [[-250, -110, 90, 56], [190, -125, 100, 50], [-240, 100, 80, 60], [200, 95, 110, 56], [-50, -150, 70, 30], [15, 140, 90, 36]];
        for (const [fx, fz, fw, fh] of nb) {
          const [px, py] = toS(fx, fz);
          g.fillStyle = 'rgba(70,52,34,.55)';
          g.fillRect(px - (fw * s) / 2, py - (fh * s) / 2, fw * s, fh * s);
          for (let yy = -fh / 2 + 3; yy < fh / 2 - 2; yy += 3.6)
            for (let xx = -fw / 2 + 3; xx < fw / 2 - 2; xx += 3.4) {
              g.fillStyle = `rgba(${(40 + r() * 30) | 0},${(70 + r() * 40) | 0},${36},.9)`;
              g.beginPath();
              g.arc(px + xx * s, py + yy * s, 1.05 * s, 0, 7);
              g.fill();
            }
        }
        // our farm soil + palms
        const [a, b] = toS(-BX + 1, -BZ + 1), [c2, d2] = toS(BX - 1, BZ - 1);
        g.fillStyle = 'rgba(74,55,36,.75)';
        g.fillRect(a, b, c2 - a, d2 - b);
        for (const p of PALMS) {
          const [px, py] = toS(p.x, p.z);
          g.fillStyle = 'rgba(0,0,0,.35)';
          g.beginPath();
          g.arc(px + 0.5 * s, py + 0.6 * s, 1.15 * s, 0, 7);
          g.fill();
          g.fillStyle = `rgb(${(38 + r() * 24) | 0},${(74 + r() * 30) | 0},${(34 + r() * 14) | 0})`;
          g.beginPath();
          g.arc(px, py, 1.1 * s, 0, 7);
          g.fill();
        }
        // pump house
        const [hx, hy] = toS(PX - 7, PZ);
        g.fillStyle = '#d9ccb0';
        g.fillRect(hx - 2.2 * s, hy - 1.8 * s, 4.4 * s, 3.6 * s);
      }
      // darken to night UI
      g.fillStyle = 'rgba(20,17,13,.32)';
      g.fillRect(0, 0, W, H);
      const v = g.createRadialGradient(W * 0.6, H * 0.55, Math.min(W, H) * 0.2, W * 0.6, H * 0.55, Math.max(W, H) * 0.75);
      v.addColorStop(0, 'rgba(20,17,13,0)');
      v.addColorStop(1, 'rgba(20,17,13,.85)');
      g.fillStyle = v;
      g.fillRect(0, 0, W, H);
    }

    function makeNdvi() {
      ndviC = document.createElement('canvas');
      ndviC.width = W;
      ndviC.height = H;
      const g = ndviC.getContext('2d')!;
      const s = sc();
      g.filter = `blur(${5 * dpr}px)`;
      for (const p of PALMS) {
        const z = DATA.zones[p.zone - 1];
        let col = STC[z.status];
        if (z.status === 'healthy' && p.health < 84) col = STC.stressed;
        if (p.zone === 4 && p.health > 78) col = STC.healthy;
        const [px, py] = toS(p.x, p.z);
        g.fillStyle = col;
        g.globalAlpha = 0.75;
        g.beginPath();
        g.arc(px, py, 2.2 * s, 0, 7);
        g.fill();
      }
      // dry patch
      const [dx, dy] = toS(34, lineZ(4));
      g.fillStyle = STC.salt;
      g.globalAlpha = 0.6;
      g.beginPath();
      g.ellipse(dx, dy, 20 * s, 7 * s, 0, 0, 7);
      g.fill();
    }

    function frame(tm: number) {
      if (!W) rs();
      if (!bg || bgSat !== satReady) makeBg();
      cx.drawImage(bg!, 0, 0);
      const s = sc();
      const st = scanT != null ? clamp((tm - scanT) / (rm ? 1200 : 4600), 0, 1) : isDone ? 1 : 0;
      // NDVI
      ndvi += (ndviT - ndvi) * (rm ? 1 : 0.08);
      if (ndvi > 0.01) {
        if (!ndviC) makeNdvi();
        cx.globalAlpha = ndvi * 0.85;
        cx.drawImage(ndviC!, 0, 0);
        cx.globalAlpha = 1;
      }
      // lines
      const nl = Math.floor(clamp((st - 0.1) / 0.6, 0, 1) * 6 + 0.0001);
      const shown = Math.max(nl, isDone ? 6 : 0);
      for (let l = 1; l <= shown; l++) {
        const [a, b] = toS(PX, lineZ(l)), [c2] = toS(EX, 0);
        cx.strokeStyle = 'rgba(43,196,208,.75)';
        cx.lineWidth = 1.4 * dpr;
        cx.setLineDash([4 * dpr, 4 * dpr]);
        cx.beginPath();
        cx.moveTo(a, b);
        cx.lineTo(c2, b);
        cx.stroke();
        cx.setLineDash([]);
      }
      for (let l = 1; l <= shown; l++) {
        const [vx, vy] = toS(PX, lineZ(l));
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
      if (nl > 0 || isDone) {
        const [a, b] = toS(PX, PZ), [, d2] = toS(0, lineZ(6));
        cx.strokeStyle = 'rgba(43,196,208,.9)';
        cx.lineWidth = 2.2 * dpr;
        cx.beginPath();
        cx.moveTo(a - 5 * s, b);
        cx.lineTo(a, b);
        cx.lineTo(a, d2);
        cx.stroke();
      }
      // boundary
      const bp = clamp((st - 0.08) / 0.5, 0, 1);
      if (bp > 0) {
        const [a, b] = toS(-BX, -BZ), [c2, d2] = toS(BX, BZ);
        const per = 2 * (c2 - a + (d2 - b));
        cx.strokeStyle = '#E3B04B';
        cx.lineWidth = 2.4 * dpr;
        cx.shadowColor = '#E3B04B';
        cx.shadowBlur = 12 * dpr;
        cx.setLineDash([per * bp, per]);
        cx.strokeRect(a, b, c2 - a, d2 - b);
        cx.setLineDash([]);
        cx.shadowBlur = 0;
        if (bp >= 1) {
          cx.fillStyle = '#E3B04B';
          cx.font = `700 ${12 * dpr}px Manrope`;
          cx.fillText('3.2 ha', a + 4 * dpr, b - 8 * dpr);
        }
      }
      // palms detected
      let cnt = 0;
      if (st > 0) {
        const [, top] = toS(0, -BZ), [, bot] = toS(0, BZ);
        const sy = top + (bot - top) * clamp(st / 0.75, 0, 1);
        for (const p of PALMS) {
          const [px, py] = toS(p.x, p.z);
          if (py <= sy) {
            cnt++;
            const age = isDone ? 9 : ((sy - py) / (bot - top)) * 8;
            cx.fillStyle = 'rgba(227,176,75,.95)';
            cx.beginPath();
            cx.arc(px, py, 0.55 * s, 0, 7);
            cx.fill();
            if (age < 1) {
              cx.strokeStyle = `rgba(43,196,208,${1 - age})`;
              cx.lineWidth = 1.3 * dpr;
              cx.beginPath();
              cx.arc(px, py, (0.6 + age * 2.4) * s, 0, 7);
              cx.stroke();
            }
          }
        }
        if (st < 0.78 && !isDone) {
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
      if (scanT != null || isDone) {
        setC('palms', isDone ? DATA.farm.palms : cnt);
        setC('area', (isDone ? 3.2 : 3.2 * clamp((st - 0.08) / 0.5, 0, 1)).toFixed(1) + ' ha');
        setC('lines', isDone ? 6 : nl);
        setC('valves', isDone ? 6 : nl);
        setC('pumps', isDone || nl > 0 ? 1 : 0);
        setC('zones', isDone || st > 0.9 ? 4 : Math.floor(clamp((st - 0.5) / 0.4, 0, 1) * 4));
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
      if (useApp.getState().screen === 'detect') {
        rs();
        frame(performance.now());
      }
    };
    addEventListener('resize', onResize);

    api.current = {
      enter() {
        rs();
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(frame);
      },
      scan() {
        if (scanT != null) return;
        isDone = false;
        scanT = performance.now();
        setMsg('scanning');
        setScanning(true);
        setDone(false);
      },
      ndvi(on) {
        ndviT = on ? 1 : 0;
      },
      reset() {
        scanT = null;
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
    // demo mode switches the health layer on through the bus
    bus.setNdvi = on => {
      setNdviOn(on);
      api.current?.ndvi(on);
    };
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', onResize);
      bus.scan = bus.resetMap = bus.setNdvi = null;
    };
  }, []);

  useEffect(() => {
    if (screen !== 'detect') return;
    api.current?.enter();
    const w = wrapRef.current!;
    w.classList.remove('fly');
    if (prev === 'landing' && !reducedMotion()) {
      void w.offsetWidth; // restart the CSS animation
      w.classList.add('fly');
    }
  }, [screen]); // eslint-disable-line react-hooks/exhaustive-deps

  const scan = () => {
    stopDemo();
    api.current?.scan();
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
      <div id="mapwrap" ref={wrapRef}>
        <canvas id="map" ref={cvRef} />
      </div>
      {satOk && <div className="attrib">{SATELLITE.attribution}</div>}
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
          <div className="scanmsg">{msg ? t(msg) : ''}</div>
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
          <button className="btn gold" disabled={!done} onClick={() => { stopDemo(); go('twin'); }}>
            {t('build')}
          </button>
        </div>
      </div>
    </section>
  );
}
