import { useEffect, useMemo } from 'react';
import { STC, ZCOL } from '../data';
import { FORECAST, makePlan, type Goal } from '../lib/planner';
import { hhmm } from '../lib/water';
import { fmt } from '../lib/util';
import { applyAiPlan, clearAiPlan, openAiPlan, setAiGoal, useApp, useT } from '../store';

const GOALS: Goal[] = ['save', 'balanced', 'yield'];
const N0 = 22, N1 = 30; // night window shown on the timeline (22:00 → 06:00)

/** Smart mode · AI planner: tonight's watering, explained zone by zone. */
export function AiPlan() {
  const t = useT();
  const s = useApp();
  const plan = useMemo(() => makePlan(s, s.aiGoal), [s.aiGoal, s.palmValves, s.live, s.sourceStatus, s.palmCount]); // eslint-disable-line react-hooks/exhaustive-deps
  const on = s.aiOpen;
  useEffect(() => {
    if (!on) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && openAiPlan(false);
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [on]);
  if (!on) return null;
  const X = (h: number) => ((h - N0) / (N1 - N0)) * 100;
  const applied = !!s.aiPlan;
  return (
    <div className="aiback" onClick={e => e.target === e.currentTarget && openAiPlan(false)}>
      <div className="aiplan panel" role="dialog" aria-modal="true" aria-labelledby="aiTitle">
        <div className="ph">
          <div>
            <div className="eyebrow" style={{ color: 'var(--gold)' }}>{t('aiEy')}</div>
            <h3 id="aiTitle" style={{ fontSize: 24, margin: '2px 0 0' }}>{t('aiH')}</h3>
          </div>
          <button className="xbtn" aria-label={t('close')} onClick={() => openAiPlan(false)}>✕</button>
        </div>

        <div className="aiinputs">
          <span className="chip c-stressed">{t('aiMax')} {FORECAST.tMax}°C</span>
          <span className="chip" style={{ color: 'var(--muted)' }}>{t('aiRh')} {FORECAST.humidity}%</span>
          <span className="chip" style={{ color: 'var(--muted)' }}>{t('aiWind')} {FORECAST.windKmh} km/h</span>
          <span className="chip c-water">ET₀ {FORECAST.et0} mm</span>
          <span className="chip" style={{ color: 'var(--muted)' }}>{t('aiWaterEc')} 2.9 dS/m</span>
          <span className="pvn">{t('aiInputs')}</span>
        </div>

        <div className="aigoal">
          <span className="eyebrow">{t('aiGoal')}</span>
          <div className="seg" role="radiogroup" aria-label={t('aiGoal')}>
            {GOALS.map(g => (
              <button key={g} role="radio" aria-checked={s.aiGoal === g} className={s.aiGoal === g ? 'on' : ''} onClick={() => setAiGoal(g)}>
                {t('goal_' + g)}
              </button>
            ))}
          </div>
        </div>

        <div className="aikpis">
          <div><div className="eyebrow">{t('aiTotal')}</div><b className="num" style={{ color: 'var(--water)' }}>{fmt(plan.totalLitres)} L</b></div>
          <div><div className="eyebrow">{t('aiVsManual')}</div><b className="num" style={{ color: plan.savedPct >= 0 ? 'var(--fresh)' : 'var(--amber)' }}>{plan.savedPct >= 0 ? '−' : '+'}{Math.abs(plan.savedPct)}%</b></div>
          <div><div className="eyebrow">{t('aiPerPalm')}</div><b className="num">{plan.needPerPalm.toFixed(0)} L</b></div>
          <div><div className="eyebrow">{t('aiDone')}</div><b className="num">{hhmm(plan.finishAt)}</b></div>
        </div>

        <div className="aitl">
          <div className="aiaxis">
            {[22, 24, 26, 28, 30].map(h => (
              <span key={h} style={{ insetInlineStart: X(h) + '%' }}>{hhmm(h)}</span>
            ))}
          </div>
          {plan.zones.map(z => (
            <div key={z.zone} className="airow">
              <div className="ailabel">
                <b>{t('zone')} {z.zone}</b>
                <span className={'chip c-' + z.status} style={{ height: 20, fontSize: 11 }}>{t(z.status)}</span>
              </div>
              <div className="aitrack">
                <div className="aibar" style={{ insetInlineStart: X(z.start) + '%', width: X(z.end) - X(z.start) + '%', background: ZCOL[z.zone - 1], boxShadow: `0 0 12px ${STC[z.status as keyof typeof STC]}66` }}>
                  <span className="num">{hhmm(z.start)}–{hhmm(z.end)}</span>
                </div>
              </div>
              <div className="aiwhy">
                <span className="num aiamt">{fmt(z.litres)} L · {z.litresPerPalm.toFixed(0)} L/{t('palm').toLowerCase()} · {Math.round(z.minutes)} {t('min')}{z.skipped ? ` · ${z.skipped} ${t('skipped').toLowerCase()}` : ''}</span>
                {z.reasons.map(r => (
                  <span key={r.key} className={'why ' + (r.pct > 0 ? 'up' : r.pct < 0 ? 'down' : '')}>
                    {t(r.key)}{r.value ? ` ${r.value}` : ''} <b className="num">{r.pct > 0 ? '+' : ''}{r.pct}%</b>
                  </span>
                ))}
              </div>
            </div>
          ))}
          <div className="airow">
            <div className="ailabel"><b>{t('aiPump')}</b><span className="pvn">{t('aiPeak')} {plan.peakPct}%</span></div>
            <div className="aitrack aiload">
              {plan.load.map((l, i) => (
                <i key={i} style={{ height: Math.max(2, Math.min(100, l)) + '%', background: l > 95 ? 'var(--amber)' : 'var(--water)' }} />
              ))}
            </div>
          </div>
        </div>

        <p className="aihow">{t('aiHow')}</p>

        <div className="aiact">
          {applied && <button className="btn ghost sm" onClick={clearAiPlan}>{t('aiUndo')}</button>}
          <button className="btn ghost" onClick={() => openAiPlan(false)}>{t('close')}</button>
          <button className="btn gold" onClick={() => applyAiPlan(plan.zones.map(z => ({ zone: z.zone, start: z.start, end: z.end, litres: z.litres })))}>
            {applied ? t('aiReapply') : t('aiApply')}
          </button>
        </div>
      </div>
    </div>
  );
}
