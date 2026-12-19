import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { go, useApp, useT } from '../store';
import { bus } from '../lib/bus';
import { clamp, reducedMotion } from '../lib/util';
import { stopDemo } from '../demo';

/* Rough continent outlines (lon, lat) for the dot globe. */
const LAND: [number, number][][] = [
  [[-17,21],[-16,12],[-8,4],[5,4],[9,4],[10,-2],[13,-12],[12,-18],[18,-35],[27,-34],[33,-26],[35,-20],[40,-15],[40,-10],[39,-4],[43,0],[51,11],[44,11],[43,13],[38,18],[34,27],[32,31],[25,32],[20,31],[10,37],[-1,36],[-6,36],[-10,30],[-13,27]],
  [[33,30],[35,28],[39,22],[43,13],[45,13],[52,16],[57,19],[59,22],[56,26],[54,24],[51,24],[51,26],[48,29],[47,30],[44,33],[39,33],[36,32]],
  [[-10,36],[-9,43],[-2,44],[-5,48],[2,51],[8,54],[10,58],[5,62],[15,69],[28,71],[40,67],[60,70],[80,73],[105,78],[140,72],[180,69],[180,65],[160,60],[142,50],[140,40],[122,30],[121,23],[110,20],[108,12],[104,9],[100,13],[98,16],[94,17],[90,22],[86,20],[80,15],[77,8],[72,20],[67,24],[62,25],[57,26],[51,30],[48,30],[44,37],[36,36],[27,37],[24,38],[22,40],[19,40],[15,40],[16,38],[12,44],[8,44],[3,43],[-1,37]],
  [[114,-22],[122,-18],[131,-12],[137,-12],[142,-11],[146,-19],[153,-26],[150,-37],[141,-38],[131,-31],[116,-35],[114,-26]],
  [[-168,66],[-140,70],[-110,73],[-80,73],[-62,60],[-56,52],[-66,45],[-70,42],[-76,35],[-81,31],[-80,25],[-83,29],[-90,29],[-97,26],[-97,21],[-90,21],[-87,15],[-83,9],[-79,8],[-92,15],[-105,20],[-110,24],[-117,33],[-124,40],[-124,48],[-135,58],[-150,60],[-165,60]],
  [[-80,8],[-72,12],[-62,10],[-50,0],[-35,-6],[-39,-14],[-48,-26],[-58,-35],[-65,-42],[-68,-52],[-74,-50],[-73,-38],[-71,-20],[-76,-14],[-81,-5],[-80,0]],
  [[-50,60],[-30,68],[-20,75],[-30,83],[-60,82],[-70,76],[-55,68]],
  [[95,5],[105,-6],[115,-8],[120,-9],[125,-2],[118,5],[110,2],[100,2]],
  [[130,31],[135,34],[140,36],[142,42],[140,41],[135,35],[130,33]],[[-5,50],[1,51],[-2,56],[-5,58],[-6,54]],[[44,-25],[47,-25],[50,-15],[49,-12],[44,-16]],
];

function pip(lo: number, la: number, poly: [number, number][]) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > la !== yj > la && lo < ((xj - xi) * (la - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/* Rough UAE outline (lon, lat): Saudi border in the west and south, Oman in the east. */
const UAE: [number, number][] = [
  [51.58, 24.26], [51.8, 24.0], [52.2, 24.1], [52.6, 24.2], [53.2, 24.1], [53.6, 24.05], [54.1, 24.25], [54.45, 24.45],
  [54.7, 24.8], [55.05, 25.05], [55.3, 25.27], [55.55, 25.5], [55.8, 25.65], [55.98, 25.82], [56.08, 26.05], [56.15, 25.95],
  [56.2, 25.6], [56.36, 25.6], [56.37, 25.25], [56.36, 24.98], [56.2, 24.85], [55.98, 24.75], [55.85, 24.45], [55.78, 24.25],
  [55.95, 24.05], [55.5, 23.95], [55.6, 23.6], [55.3, 23.1], [55.2, 22.7], [54.0, 22.85], [52.6, 22.95], [51.75, 23.95],
];
const UAE_C: [number, number] = [54.3, 23.9];

const D = Math.PI / 180;
/* [lat, lon, land, uae, size] */
const PTS: [number, number, boolean, boolean, number][] = [];
{
  const N = 9000;
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N, lat = Math.asin(y);
    let lon = (i * 2.399963) % (2 * Math.PI);
    if (lon > Math.PI) lon -= 2 * Math.PI;
    const lo = lon / D, la = lat / D;
    const uae = pip(lo, la, UAE);
    PTS.push([lat, lon, uae || LAND.some(p => pip(lo, la, p)), uae, 1]);
  }
  // the UAE is ~0.02% of the globe: fill it with a dense grid so it reads from far away
  for (let la = 22.6; la <= 26.2; la += 0.16)
    for (let lo = 51.5; lo <= 56.5; lo += 0.16) if (pip(lo, la, UAE)) PTS.push([la * D, lo * D, true, true, 0.8]);
}

export const VIDEO_ID = '91blfpu9BQs';

export function Landing() {
  const t = useT();
  const screen = useApp(s => s.screen);
  const ref = useRef<HTMLCanvasElement>(null);
  const [fading, setFading] = useState(false);
  const [video, setVideo] = useState(false);
  useEffect(() => {
    if (!video) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setVideo(false);
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [video]);
  const ctl = useRef<{ run(): void; stop(): void; reset(): void } | null>(null);

  useEffect(() => {
    const cv = ref.current!, cx = cv.getContext('2d')!;
    let W = 0, H = 0, dpr = 1, raf = 0, rot = -54.3 * D, tilt = 18 * D, R = 1;
    let zoom: null | { t: number; r0: number; r1: number; t0: number; cb?: () => void } = null;
    const rm = reducedMotion();
    const rs = () => {
      dpr = Math.min(devicePixelRatio, 2);
      W = cv.width = cv.clientWidth * dpr;
      H = cv.height = cv.clientHeight * dpr;
    };
    addEventListener('resize', rs);
    function draw(tm: number) {
      if (!W) rs();
      const base = Math.min(W, H) * 0.34;
      let r = base * R;
      const ox = W / 2, oy = H * 0.36;
      if (zoom) {
        const k = clamp((tm - zoom.t) / (rm ? 600 : 2300), 0, 1);
        const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        rot = zoom.r0 + (zoom.r1 - zoom.r0) * Math.min(1, e * 1.6);
        tilt = zoom.t0 + (23.6 * D - zoom.t0) * Math.min(1, e * 1.6);
        R = 1 + e * e * 13;
        r = base * R;
        if (k >= 1) {
          const cb = zoom.cb;
          zoom = null;
          cb?.();
        }
      } else if (!rm) rot = -54.3 * D + Math.sin(tm / 9000) * 38 * D;
      cx.clearRect(0, 0, W, H);
      const g = cx.createRadialGradient(ox, oy, r * 0.85, ox, oy, r * 1.25);
      g.addColorStop(0, 'rgba(43,196,208,.10)');
      g.addColorStop(1, 'rgba(43,196,208,0)');
      cx.fillStyle = g;
      cx.fillRect(0, 0, W, H);
      cx.fillStyle = 'rgba(30,26,20,.9)';
      cx.beginPath();
      cx.arc(ox, oy, r, 0, 7);
      cx.fill();
      const ct = Math.cos(tilt), st = Math.sin(tilt), ds = Math.max(1.1 * dpr, r / 150);
      for (const [la, lo, land, uae, sz] of PTS) {
        const l = lo + rot, cl = Math.cos(la), x3 = cl * Math.sin(l), y3 = Math.sin(la), z3 = cl * Math.cos(l);
        const yy = y3 * ct - z3 * st, zz = y3 * st + z3 * ct;
        if (zz <= 0) continue;
        const px = ox + r * x3, py = oy - r * yy;
        if (px < -20 || py < -20 || px > W + 20 || py > H + 20) continue;
        let d2 = ds;
        if (uae) {
          cx.fillStyle = 'rgba(43,196,208,' + (0.55 + 0.45 * zz) + ')';
          d2 = ds * 1.5 * sz;
        } else if (land) cx.fillStyle = 'rgba(227,176,75,' + (0.25 + 0.6 * zz) + ')';
        else cx.fillStyle = 'rgba(233,216,180,' + (0.05 + 0.07 * zz) + ')';
        cx.fillRect(px - d2 / 2, py - d2 / 2, d2, d2);
      }
      // pin
      {
        const la = 23.126 * D, l = 53.77 * D + rot, cl = Math.cos(la), x3 = cl * Math.sin(l), y3 = Math.sin(la), z3 = cl * Math.cos(l);
        const yy = y3 * ct - z3 * st, zz = y3 * st + z3 * ct;
        if (zz > 0) {
          const px = ox + r * x3, py = oy - r * yy, ph = rm ? 0 : (tm / 600) % 1, pr = (6 + ph * 18) * dpr;
          cx.strokeStyle = 'rgba(43,196,208,' + (1 - ph) + ')';
          cx.lineWidth = 2 * dpr;
          cx.beginPath();
          cx.arc(px, py, pr, 0, 7);
          cx.stroke();
          cx.fillStyle = '#2BC4D0';
          cx.shadowColor = '#2BC4D0';
          cx.shadowBlur = 14 * dpr;
          cx.beginPath();
          cx.arc(px, py, 4 * dpr, 0, 7);
          cx.fill();
          cx.shadowBlur = 0;
        }
      }
      // "UAE" call-out with a leader line, while the country faces us
      {
        const la = UAE_C[1] * D, l = UAE_C[0] * D + rot, cl = Math.cos(la);
        const x3 = cl * Math.sin(l), y3 = Math.sin(la), z3 = cl * Math.cos(l);
        const yy = y3 * ct - z3 * st, zz = y3 * st + z3 * ct;
        const a = clamp((zz - 0.25) / 0.3, 0, 1) * (zoom ? clamp(1 - (R - 1) / 3, 0, 1) : 1);
        if (a > 0.01) {
          const px = ox + r * x3, py = oy - r * yy;
          const lx = px + 70 * dpr, ly = py - 64 * dpr;
          const ar = useApp.getState().lang === 'ar';
          cx.globalAlpha = a;
          cx.strokeStyle = 'rgba(43,196,208,.8)';
          cx.lineWidth = 1.5 * dpr;
          cx.beginPath();
          cx.moveTo(px + 6 * dpr, py - 6 * dpr);
          cx.lineTo(lx, ly);
          cx.lineTo(lx + 150 * dpr, ly);
          cx.stroke();
          cx.fillStyle = '#E9D8B4';
          cx.font = `800 ${17 * dpr}px ${ar ? '"IBM Plex Sans Arabic"' : 'Manrope'}, sans-serif`;
          cx.fillText(ar ? 'الإمارات العربية المتحدة' : 'United Arab Emirates', lx + 4 * dpr, ly - 8 * dpr);
          cx.fillStyle = '#2BC4D0';
          cx.font = `600 ${13 * dpr}px ${ar ? '"IBM Plex Sans Arabic"' : 'Manrope'}, sans-serif`;
          cx.fillText(ar ? 'ليوا، منطقة الظفرة' : 'Liwa, Al Dhafra Region', lx + 4 * dpr, ly + 18 * dpr);
          cx.globalAlpha = 1;
        }
      }
      raf = requestAnimationFrame(draw);
    }
    ctl.current = {
      run() {
        if (!raf) raf = requestAnimationFrame(draw);
      },
      stop() {
        cancelAnimationFrame(raf);
        raf = 0;
      },
      reset() {
        R = 1;
        zoom = null;
        tilt = 18 * D;
        setFading(false);
      },
    };
    bus.zoomGlobe = cb => {
      let r1 = -53.77 * D;
      while (r1 - rot > Math.PI) r1 -= 2 * Math.PI;
      while (rot - r1 > Math.PI) r1 += 2 * Math.PI;
      zoom = { t: performance.now(), r0: rot, r1, t0: tilt, cb };
      setFading(true);
      ctl.current?.run();
    };
    bus.resetGlobe = () => {
      ctl.current?.reset();
      ctl.current?.run();
    };
    return () => {
      ctl.current?.stop();
      removeEventListener('resize', rs);
      bus.zoomGlobe = bus.resetGlobe = null;
    };
  }, []);

  useEffect(() => {
    if (screen === 'landing') {
      ctl.current?.reset();
      ctl.current?.run();
    } else ctl.current?.stop();
  }, [screen]);

  const find = () => {
    stopDemo();
    bus.zoomGlobe?.(() => go('detect'));
  };

  return (
    <section className={'screen' + (screen === 'landing' ? ' on' : '') + (fading ? ' landing-fade' : '')} id="s-landing">
      <canvas id="globe" ref={ref} />
      <div className="hero">
        <h1>
          Raiy — <em>{t('heroTitle')}</em>
        </h1>
        <div className="ar">{t('heroAlt')}</div>
        <p>{t('heroSub')}</p>
        <div className="herobtns">
          <button className="btn gold" onClick={find}>
            {t('cta')}
          </button>
          <button className="btn ghost" onClick={() => { stopDemo(); setVideo(true); }}>
            ▶ {t('watchVideo')}
          </button>
        </div>
      </div>
      {video && createPortal(
        <div className="vidmodal" role="dialog" aria-modal="true" aria-label={t('watchVideo')} onClick={() => setVideo(false)}>
          <div className="vidbox" onClick={e => e.stopPropagation()}>
            <button className="vidclose" aria-label={t('closeVideo')} onClick={() => setVideo(false)} autoFocus>✕</button>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${VIDEO_ID}?rel=0`}
              title="Raiy video"
              allow="encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        </div>,
        document.body,
      )}
      <div className="loc num">24.0°N · 53.8°E · Al Dhafra, UAE</div>
    </section>
  );
}
