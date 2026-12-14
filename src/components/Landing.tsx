import { useEffect, useRef, useState } from 'react';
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

const D = Math.PI / 180;
const PTS: [number, number, boolean, boolean][] = [];
{
  const N = 8000;
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N, lat = Math.asin(y);
    let lon = (i * 2.399963) % (2 * Math.PI);
    if (lon > Math.PI) lon -= 2 * Math.PI;
    const lo = lon / D, la = lat / D;
    PTS.push([lat, lon, LAND.some(p => pip(lo, la, p)), Math.abs(lo - 53.8) < 5 && Math.abs(la - 23.6) < 3.5]);
  }
}

export function Landing() {
  const t = useT();
  const screen = useApp(s => s.screen);
  const ref = useRef<HTMLCanvasElement>(null);
  const [fading, setFading] = useState(false);
  const ctl = useRef<{ run(): void; stop(): void; reset(): void } | null>(null);

  useEffect(() => {
    const cv = ref.current!, cx = cv.getContext('2d')!;
    let W = 0, H = 0, dpr = 1, raf = 0, rot = -20 * D, tilt = 18 * D, R = 1;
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
      } else if (!rm) rot += 0.0016;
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
      for (const [la, lo, land, uae] of PTS) {
        const l = lo + rot, cl = Math.cos(la), x3 = cl * Math.sin(l), y3 = Math.sin(la), z3 = cl * Math.cos(l);
        const yy = y3 * ct - z3 * st, zz = y3 * st + z3 * ct;
        if (zz <= 0) continue;
        const px = ox + r * x3, py = oy - r * yy;
        if (px < -20 || py < -20 || px > W + 20 || py > H + 20) continue;
        if (uae) cx.fillStyle = 'rgba(43,196,208,' + (0.5 + 0.5 * zz) + ')';
        else if (land) cx.fillStyle = 'rgba(227,176,75,' + (0.25 + 0.6 * zz) + ')';
        else cx.fillStyle = 'rgba(233,216,180,' + (0.05 + 0.07 * zz) + ')';
        cx.fillRect(px - ds / 2, py - ds / 2, ds, ds);
      }
      // pin
      {
        const la = 23.13 * D, l = 53.77 * D + rot, cl = Math.cos(la), x3 = cl * Math.sin(l), y3 = Math.sin(la), z3 = cl * Math.cos(l);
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
        <button className="btn gold" onClick={find}>
          {t('cta')}
        </button>
      </div>
      <div className="loc num">24.0°N · 53.8°E · Al Dhafra, UAE</div>
    </section>
  );
}
