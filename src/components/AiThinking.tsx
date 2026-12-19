import { useEffect, useMemo, useState } from 'react';
import { DATA } from '../data';
import { detection } from '../lib/imagery';
import { GROUND, LG, PALMS } from '../lib/layout';
import { FORECAST, makePlan, PALM_LPH, PUMP_LPH } from '../lib/planner';
import { skipThinking, THINK_MS } from '../lib/thinking';
import { hhmm } from '../lib/water';
import { fmt } from '../lib/util';
import { useApp, useT } from '../store';

interface Step {
  key: string;
  detail: string;
}

/** median distance from each palm to its nearest neighbour, in metres */
function spacing(pts: { x: number; y: number }[]) {
  if (pts.length < 2) return 0;
  const d = pts.map((p, i) => {
    let m = Infinity;
    for (let j = 0; j < pts.length; j++) {
      if (j === i) continue;
      const dx = pts[j].x - p.x, dy = pts[j].y - p.y, q = dx * dx + dy * dy;
      if (q < m) m = q;
    }
    return Math.sqrt(m);
  });
  d.sort((a, b) => a - b);
  return d[Math.floor(d.length / 2)];
}

/** "Raiy AI is thinking": a progress ring and the reasoning from the satellite scan to tonight's plan,
    step by step, using the real detection and the AI planner. */
export function AiThinking() {
  const t = useT();
  const on = useApp(s => s.thinking);
  const lang = useApp(s => s.lang);
  const [n, setN] = useState(0);
  const [pct, setPct] = useState(0);

  const steps: Step[] = useMemo(() => {
    if (!on) return [];
    const s = useApp.getState();
    const plan = makePlan(s, 'balanced');
    const det = detection;
    const palms = det?.palms.length ?? s.palmCount;
    const box = det?.box;
    const w = box ? Math.round(box.x1 - box.x0) : 0, h = box ? Math.round(box.y1 - box.y0) : 0;
    const area = det?.areaHa ?? DATA.farm.areaHa;
    const sp = det ? spacing(det.palms) : 0;
    const lineGap = GROUND ? LG / GROUND.metresToUnits : 0;
    const z = (id: number) => `${t('zone')} ${id}`;
    const bad = DATA.zones.filter(x => x.status !== 'healthy');
    const inZone = (id: number) => PALMS.filter(p => p.zone === id).length;
    const healthyPct = Math.round((PALMS.filter(p => DATA.zones.find(x => x.id === p.zone)?.status === 'healthy').length / Math.max(1, PALMS.length)) * 100);
    const leach = Math.max(0, ...plan.zones.map(p => p.reasons.find(r => r.key === 'rSalt')?.pct ?? 0));
    const atOnce = Math.floor(PUMP_LPH / PALM_LPH);
    return [
      { key: 'th1', detail: `${fmt(palms)} ${t('thPalms')} · ${area.toFixed(2)} ha${w ? ` · ${w} × ${h} m` : ''}` },
      { key: 'th2', detail: `≈ ${sp.toFixed(1)} ${t('thApart')} · ${Math.round(palms / area)} ${t('thPerHa')}` },
      { key: 'th3', detail: `6 ${t('thLines')}${lineGap ? ` · ${t('thEvery')} ${lineGap.toFixed(0)} m` : ''} · ${t('thMain')}` },
      { key: 'th4', detail: `${healthyPct}% ${t('thHealthy')} · ${bad.map(x => `${z(x.id)} ${t(x.status)} (${inZone(x.id)})`).join(' · ')}` },
      { key: 'th5', detail: `6 ${t('thLineV')} · ${fmt(palms)} ${t('thPalmV')} · 1 ${t('thPump')}` },
      { key: 'th6', detail: `${FORECAST.tMax}°C · ET₀ ${FORECAST.et0} mm → ${plan.needPerPalm.toFixed(0)} L/${t('palm').toLowerCase()} · ${t('thSaltZ')} +${leach}%` },
      { key: 'th7', detail: `${atOnce} ${t('thAtOnce')} · ${plan.zones.slice().sort((a, b) => b.priority - a.priority).map(p => z(p.zone)).join(' → ')}` },
      { key: 'th8', detail: `${fmt(plan.totalLitres)} L · −${plan.savedPct}% · ${t('thDone')} ${hhmm(plan.finishAt)}` },
    ];
  }, [on, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!on) {
      setN(0);
      setPct(0);
      return;
    }
    const t0 = performance.now();
    const per = (THINK_MS - 900) / 8;
    let raf = 0;
    const tick = () => {
      const e = performance.now() - t0;
      setN(Math.min(8, Math.floor(e / per) + 1));
      setPct(Math.min(100, Math.round((e / (THINK_MS - 600)) * 100)));
      if (e < THINK_MS) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on]);

  if (!on) return null;
  const R = 54, C = 2 * Math.PI * R;
  const done = pct >= 100;
  return (
    <div className="think" role="status" aria-live="polite">
      <div className="thinkcard panel">
        <div className="thinkring">
          <svg viewBox="0 0 128 128" aria-hidden="true">
            <circle cx="64" cy="64" r={R} className="tr-bg" />
            <circle cx="64" cy="64" r={R} className="tr-fg" style={{ strokeDasharray: C, strokeDashoffset: C * (1 - pct / 100) }} />
            <circle cx="64" cy="64" r={R - 12} className="tr-spin" />
          </svg>
          <div className="thinkpct num">{done ? '✓' : pct + '%'}</div>
        </div>
        <div className="eyebrow" style={{ color: 'var(--gold)' }}>{t('thEy')}</div>
        <h3>{done ? t('thReady') : t('thH')}</h3>
        <p className="thinksub">{t('thSub')}</p>
        <ol className="thinksteps">
          {steps.map((st, i) => {
            const state = i + 1 < n || done ? 'done' : i + 1 === n ? 'now' : 'wait';
            return (
              <li key={st.key} className={state}>
                <span className="ti" aria-hidden="true">{state === 'done' ? '✓' : state === 'now' ? <i className="spin" /> : ''}</span>
                <span className="tt">{t(st.key)}</span>
                {state !== 'wait' && <span className="td num">{st.detail}</span>}
              </li>
            );
          })}
        </ol>
        {!useApp.getState().demo && !done && (
          <button className="btn ghost sm" style={{ marginTop: 8 }} onClick={skipThinking}>{t('thSkip')}</button>
        )}
      </div>
    </div>
  );
}
