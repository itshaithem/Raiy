import { useEffect, useRef } from 'react';
import { DATA } from '../data';
import { clamp, ease, fmt, reducedMotion } from '../lib/util';
import { locateLeak, selectZoneFly } from '../lib/actions';
import { go, useApp, useT } from '../store';
import { stopDemo } from '../demo';

const W = 560, H = 240, pl = 34, pb = 26, pt = 10;
const LC = ['#6FA84A', '#9BC26E', '#E2583E', '#C8782A'];
const IMPACT = Math.round((DATA.kpis.litresSaved * 52 * 100) / 1e6);

/** Number that counts up over ~1.3 s each time `run` changes. Writes to the DOM directly. */
function CountUp({ to, pre = '', suf = '', run, className }: { to: number; pre?: string; suf?: string; run: number; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (!run || reducedMotion()) {
      el.textContent = pre + fmt(to) + suf;
      return;
    }
    const t0 = performance.now();
    let raf = 0;
    const f = (n: number) => {
      const k = clamp((n - t0) / 1300, 0, 1);
      el.textContent = pre + fmt(to * ease(k)) + suf;
      if (k < 1) raf = requestAnimationFrame(f);
    };
    f(t0);
    return () => cancelAnimationFrame(raf);
  }, [run, to, pre, suf]);
  return <b ref={ref} className={className}>{pre}0{suf}</b>;
}

export function Insights() {
  const t = useT();
  const screen = useApp(s => s.screen);
  const lang = useApp(s => s.lang);
  const flush = useApp(s => s.flush);
  const on = screen === 'insights';
  // bump on every visit so counters replay
  const visits = useRef(0);
  const last = useRef(screen);
  if (on && last.current !== 'insights') visits.current++;
  last.current = screen;
  const run = visits.current;

  const d = DATA.weekly, mx = 60, bw = (W - pl - 10) / 7;
  const am = d.manual.reduce((a, b) => a + b) / 7, as = d.smart.reduce((a, b) => a + b) / 7;
  const sal = DATA.salinity, mx2 = 8, n = sal.z[0].length;
  const X = (i: number) => pl + (i / (n - 1)) * (W - pl - 60);
  const Y = (v: number) => H - pb - (v / mx2) * (H - pb - pt);
  const ys: number[] = [];
  const labelY = sal.z.map(arr => {
    let ly = Y(arr[n - 1]) + 4;
    ys.forEach(o => {
      if (Math.abs(o - ly) < 13) ly = o + 13;
    });
    ys.push(ly);
    return ly;
  });

  const onAlert = (id: string) => {
    stopDemo();
    if (id === 'leak') locateLeak();
    else {
      go('control');
      selectZoneFly(id === 'salt' ? 3 : 4);
    }
  };

  const insH = t('insH').split(/<em>|<\/em>/);

  return (
    <section className={'screen' + (on ? ' on' : '')} id="s-insights">
      <div className="ins">
        <div>
          <div className="eyebrow">{t('insEy')}</div>
          <h2>
            {insH[0]}
            <em>{insH[1]}</em>
            {insH[2]}
          </h2>
          <div className="sample">{t('sample')}</div>
        </div>
        <div className="kpis">
          <div className="kpi"><div className="eyebrow">{t('k1')}</div><CountUp className="num gd" to={31} suf="%" run={run} /><div className="d">{t('k1d')}</div></div>
          <div className="kpi"><div className="eyebrow">{t('k2')}</div><CountUp className="num wt" to={48600} run={run} /><div className="d">{t('k2d')}</div></div>
          <div className="kpi"><div className="eyebrow">{t('k3')}</div><CountUp className="num" to={4} pre="↓ " suf="%" run={run} /><div className="d">{t('k3d')}</div></div>
          <div className="kpi"><div className="eyebrow">{t('k4')}</div><CountUp className="num cr" to={1} run={run} /><div className="d" style={{ color: 'var(--muted)' }}>{t('k4d')}</div></div>
        </div>
        <div className="grid2">
          <div className="card">
            <h3>{t('ch1')}</h3>
            <div className="sub">{t('ch1s')}</div>
            <svg className="chart" viewBox="0 0 560 240" role="img" aria-label={t('ch1')}>
              {[0, 20, 40, 60].map(v => {
                const y = H - pb - (v / mx) * (H - pb - pt);
                return (
                  <g key={v}>
                    <line x1={pl} x2={W} y1={y} y2={y} stroke="rgba(233,216,180,.08)" />
                    <text x={pl - 6} y={y + 4} textAnchor="end" fontSize="11" fill="#A8987A">{v}</text>
                  </g>
                );
              })}
              {d.manual.map((m, i) => {
                const x = pl + i * bw + bw * 0.14, w = bw * 0.34, hm = (m / mx) * (H - pb - pt), hs = (d.smart[i] / mx) * (H - pb - pt);
                return (
                  <g key={i}>
                    <rect x={x} y={H - pb - hm} width={w} height={hm} rx="4" fill="#6B3A1E"><title>{m} L</title></rect>
                    <rect x={x + w + 3} y={H - pb - hs} width={w} height={hs} rx="4" fill="#2BC4D0" style={{ filter: 'drop-shadow(0 0 4px rgba(43,196,208,.5))' }}><title>{d.smart[i]} L</title></rect>
                    <text x={x + w + 1} y={H - 8} textAnchor="middle" fontSize="11" fill="#A8987A">{lang === 'ar' ? d.daysAr[i] : d.days[i]}</text>
                  </g>
                );
              })}
              <text x={W - 4} y="22" textAnchor="end" fontSize="13" fontWeight="700" fill="#E3B04B" fontFamily="Manrope">{am.toFixed(0)} → {as.toFixed(0)} L</text>
            </svg>
            <div className="lg">
              <span><i style={{ background: '#6B3A1E' }} /><span>{t('manual')}</span></span>
              <span><i style={{ background: '#2BC4D0' }} /><span>{t('smartw')}</span></span>
            </div>
          </div>
          <div className="card">
            <h3>{t('ch2')}</h3>
            <div className="sub">{t('ch2s')}</div>
            <svg className="chart" viewBox="0 0 560 240" role="img" aria-label={t('ch2')}>
              <rect x={pl} y={Y(sal.safeMax)} width={W - pl - 60} height={Y(0) - Y(sal.safeMax)} fill="rgba(111,168,74,.10)" />
              <text x={pl + 6} y={Y(sal.safeMax) + 14} fontSize="11" fill="#6FA84A">{t('safe')} {'<'} {sal.safeMax} dS/m</text>
              {[0, 2, 4, 6, 8].map(v => (
                <g key={v}>
                  <line x1={pl} x2={W - 60} y1={Y(v)} y2={Y(v)} stroke="rgba(233,216,180,.08)" />
                  <text x={pl - 6} y={Y(v) + 4} textAnchor="end" fontSize="11" fill="#A8987A">{v}</text>
                </g>
              ))}
              {sal.z.map((arr, zi) => (
                <g key={zi}>
                  <polyline points={arr.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ')} fill="none" stroke={LC[zi]} strokeWidth={zi === 2 ? 3 : 2} strokeLinejoin="round" />
                  <circle cx={X(n - 1)} cy={Y(arr[n - 1])} r="3.5" fill={LC[zi]} />
                  <text x={X(n - 1) + 8} y={labelY[zi]} fontSize="11" fontWeight="700" fill={LC[zi]}>Z{zi + 1} {arr[n - 1]}</text>
                </g>
              ))}
              {flush && <path d={`M${X(n - 1)} ${Y(sal.z[2][n - 1])} L${X(n - 1) + 30} ${Y(5.9)}`} stroke="#2BC4D0" strokeDasharray="4 4" strokeWidth="2" fill="none" />}
            </svg>
            <div className="lg">
              {DATA.zones.map((z, i) => (
                <span key={z.id}><i style={{ background: LC[i] }} />{t('zone')} {z.id}</span>
              ))}
            </div>
          </div>
        </div>
        <div className="grid2">
          <div className="card">
            <h3 style={{ marginBottom: 12 }}>{t('alerts')}</h3>
            <div>
              {DATA.alerts.map(a => (
                <div key={a.id} className={'alert' + (a.level === 'crit' ? ' crit' : '')} role={a.level === 'crit' ? 'alert' : 'status'}>
                  <span className="ad" />
                  <div>
                    <div className="at">{t('a_' + a.id + '_t')}</div>
                    <div className="ab">{t('a_' + a.id + '_b')}</div>
                  </div>
                  <button className={'btn ' + (a.level === 'crit' ? 'gold' : 'ghost') + ' sm'} onClick={() => onAlert(a.id)}>
                    {a.id === 'leak' ? t('locate') : t('view')}
                  </button>
                </div>
              ))}
            </div>
          </div>
          <div className="impact">
            <div className="eyebrow" style={{ color: 'var(--sand)' }}>{t('impH')}</div>
            <CountUp className="num" to={IMPACT} run={run} />
            <div style={{ fontSize: 17, fontWeight: 600 }}>{t('impU')}</div>
            <div style={{ fontSize: 13, color: 'rgba(233,216,180,.75)' }}>{t('impS')}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
