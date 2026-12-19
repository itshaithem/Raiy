import { useEffect, useMemo, useState } from 'react';
import { DATA } from '../data';
import { FORECAST, makePlan, PALM_LPH, PUMP_LPH } from '../lib/planner';
import { hhmm } from '../lib/water';
import { fmt } from '../lib/util';
import { useApp, useT } from '../store';

/** how long the overlay reasons before the next screen opens */
export const THINK_MS = 7600;

interface Step {
  key: string;
  detail: string;
}

/** "Raiy AI is thinking": a progress ring and the planner's reasoning, step by step, from the farm's real numbers. */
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
    const zones = DATA.zones;
    const z = (id: number) => `${t('zone')} ${id}`;
    const dry = zones.slice().sort((a, b) => a.moisture - b.moisture)[0];
    const salty = zones.slice().sort((a, b) => b.ec - a.ec)[0];
    const leach = plan.zones.find(p => p.zone === salty.id)?.reasons.find(r => r.key === 'rSalt')?.pct ?? 0;
    const palms = s.palmCount;
    const closed = s.palmValves.filter(v => v === false).length;
    const order = plan.zones.slice().sort((a, b) => b.priority - a.priority).map(p => z(p.zone)).join(' → ');
    const atOnce = Math.floor(PUMP_LPH / PALM_LPH);
    return [
      { key: 'th1', detail: `${z(dry.id)} ${dry.moisture}% · ${t('thTarget')} 30%` },
      { key: 'th2', detail: `${z(salty.id)} ${salty.ec} dS/m > 4 → ${t('thLeach')} +${leach}%` },
      { key: 'th3', detail: `${FORECAST.tMax}°C · ET₀ ${FORECAST.et0} mm → ${plan.needPerPalm.toFixed(0)} L / ${t('palm').toLowerCase()}` },
      { key: 'th4', detail: `${fmt(palms)} ${t('thPalms')} · ${closed} ${t('thSkipped')}` },
      { key: 'th5', detail: `${fmt(PUMP_LPH)} L/h = ${atOnce} ${t('thAtOnce')} · 22:00–06:00` },
      { key: 'th6', detail: order },
      { key: 'th7', detail: `${fmt(plan.totalLitres)} L · −${plan.savedPct}% · ${t('thDone')} ${hhmm(plan.finishAt)}` },
      { key: 'th8', detail: `${t('thHw')} → 6 ${t('thLineV')} → ${fmt(palms)} ${t('thPalmV')}` },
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
      </div>
    </div>
  );
}
