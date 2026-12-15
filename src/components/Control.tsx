import { useEffect, useState } from 'react';
import { DATA, STC, ZCOL } from '../data';
import { clamp, fmt } from '../lib/util';
import { selectValveFly, selectZoneFly } from '../lib/actions';
import { acceptFlush, openAiPlan, linePalms, mainFlow, pumpRunning, setSmart, setValve, toggleEdit, undoFlush, useApp, useT, valveFlow } from '../store';
import { stateWord, ValveSwitch } from './SidePanel';
import { zoneWindows } from '../lib/water';
import { stopDemo } from '../demo';

export function Control() {
  const screen = useApp(s => s.screen);
  return (
    <section className={'screen passthru' + (screen === 'control' ? ' on' : '')} id="s-control">
      <ValvePanel />
      <div className="rp">
        <div className="panel">
          <SchedulePanel />
        </div>
      </div>
      <LiveStrip />
    </section>
  );
}

function ValvePanel() {
  const t = useT();
  const s = useApp();
  const nOpen = DATA.valves.filter(v => s.valves[v.id]).length;
  return (
    <div className="lp panel">
      <div className="ph">
        <h3>
          <span>{t('valves')}</span> <span style={{ color: 'var(--gold)' }}>· 6</span>
        </h3>
        <span className="chip c-water num">{nOpen} / {DATA.valves.length} {t('openL')}</span>
      </div>
      <div style={{ display: 'grid', gap: 8 }}>
        {DATA.zones.map(z => (
          <div key={z.id} className={'zgrp' + (s.selZone === z.id ? ' sel' : '')}>
            <div className="zh" onClick={() => { stopDemo(); selectZoneFly(z.id); }}>
              <span className="dot" style={{ width: 8, height: 8, borderRadius: '50%', background: STC[z.status] }} />
              {t('zone')} {z.id}
              <span className="mt num">{fmt(s.litres[z.id - 1])} L {t('today')}</span>
            </div>
            {DATA.valves.filter(v => v.zone === z.id).map(v => {
              const o = s.valves[v.id];
              const pend = s.pending['v' + v.id];
              const c = linePalms(v.line, s);
              return (
                <div key={v.id} className={'valve' + (s.selValve === v.id ? ' sel' : '')}>
                  <button className="vopen" aria-label={`${t('details')} V${v.id}`} onClick={() => { stopDemo(); selectValveFly(v.id); }}>
                  <span className={'vid' + (o ? ' o' : '')}>V{v.id}</span>
                  <div className="inf">
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{t('line')} {v.line}</div>
                    <div className="mt num"><span className="fl">{valveFlow(v.id, s).toFixed(1)} L/min</span></div>
                    <div className={'pvn num' + (c.open < c.all ? ' closed' : '')}>{c.open}/{c.all} {t('palmValves')}</div>
                  </div>
                  </button>
                  <span className={'st' + (pend != null ? ' pend' : o ? ' o' : '')}>{stateWord(t, o, pend)}</span>
                  <ValveSwitch on={o} pending={pend} label={`${t('valveL')} V${v.id}`} onToggle={() => setValve(v.id, !o)} />
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <hr className="hl" style={{ margin: '4px 0' }} />
      <div className="tg">
        <div>
          <div style={{ fontWeight: 800 }}>{t('smart')}</div>
          <div className="mt" style={{ fontSize: 12.5, color: 'var(--muted)' }}>{t('smartSub')}</div>
        </div>
        <button className="sw goldsw" role="switch" aria-checked={s.smart} aria-label={t('smart')} onClick={() => { stopDemo(); setSmart(!s.smart); }} />
      </div>
      <Reco />
      {s.smart && (
        <button className="btn ghost sm aibtn" onClick={() => { stopDemo(); openAiPlan(); }}>
          ✦ {t('aiOpenBtn')}
        </button>
      )}
    </div>
  );
}

function Reco() {
  const t = useT();
  const smart = useApp(s => s.smart);
  const flush = useApp(s => s.flush);
  const editing = useApp(s => s.editing);
  if (!smart) return <div />;
  if (flush)
    return (
      <div className="reco" style={{ borderColor: 'rgba(111,168,74,.5)' }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span className="chip c-healthy">✓</span>
          <span style={{ fontWeight: 600 }}>{t('accepted')}</span>
        </div>
        <div>
          <button className="btn ghost sm" onClick={() => { stopDemo(); undoFlush(); }}>{t('undo')}</button>
        </div>
      </div>
    );
  return (
    <div className="reco">
      <div className="eyebrow">{t('recoEy')}</div>
      <p>{t('reco')}</p>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <button className="btn gold sm" onClick={() => { stopDemo(); acceptFlush(); }}>{t('accept')}</button>
        <button className="btn ghost sm" onClick={() => { stopDemo(); toggleEdit(); }}>{t('edit')}</button>
        {editing && <span style={{ fontSize: 13, color: 'var(--muted)' }}>{t('editMsg')}</span>}
      </div>
    </div>
  );
}

function arcPath(a0: number, a1: number, r: number, cx = 110, cy = 110) {
  const p = (h: number) => {
    const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  };
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${a1 - a0 > 12 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
}

function SchedulePanel() {
  const t = useT();
  const app = useApp();
  const lang = useApp(s => s.lang);
  const flush = useApp(s => s.flush);
  const editing = useApp(s => s.editing);
  const flushStart = useApp(s => s.flushStart);
  const live = useApp(s => s.sourceStatus === 'live');
  // demo story is set at 21:40; with live hardware the dial shows the real time
  const d = new Date();
  const nowH = live ? d.getHours() + d.getMinutes() / 60 : 21 + 40 / 60;
  const nowS = live ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : '21:40';
  const a = (nowH / 24) * Math.PI * 2 - Math.PI / 2;
  return (
    <>
      <div className="ph" style={{ marginBottom: 6 }}>
        <h3>{t('schedule')}</h3>
        {app.aiPlan ? (
          <button className="chip c-water aichip" onClick={() => openAiPlan()}>✦ {t('aiOnDial')}</button>
        ) : (
          <span className="eyebrow">{t('h24')}</span>
        )}
      </div>
      <svg id="dial" viewBox="0 0 220 220" aria-label="24-hour irrigation schedule">
        <path d={arcPath(19, 24, 70)} stroke="rgba(43,60,110,.28)" strokeWidth="40" fill="none" />
        <path d={arcPath(0, 6.5, 70)} stroke="rgba(43,60,110,.28)" strokeWidth="40" fill="none" />
        <path d={arcPath(6.5, 8, 70)} stroke="rgba(227,176,75,.18)" strokeWidth="40" fill="none" />
        <circle cx="110" cy="110" r="90" fill="none" stroke="rgba(233,216,180,.10)" />
        <circle cx="110" cy="110" r="50" fill="none" stroke="rgba(233,216,180,.10)" />
        {Array.from({ length: 24 }, (_, i) => {
          const an = (i / 24) * Math.PI * 2 - Math.PI / 2, r0 = i % 6 ? 86 : 82;
          return (
            <g key={i}>
              <line x1={110 + Math.cos(an) * r0} y1={110 + Math.sin(an) * r0} x2={110 + Math.cos(an) * 90} y2={110 + Math.sin(an) * 90} stroke="rgba(233,216,180,.35)" strokeWidth="1" />
              {i % 6 === 0 && (
                <text x={110 + Math.cos(an) * 100} y={110 + Math.sin(an) * 100 + 4} textAnchor="middle" fontSize="10" fill="#A8987A" fontFamily="Manrope">
                  {String(i).padStart(2, '0')}
                </text>
              )}
            </g>
          );
        })}
        {DATA.zones.map((z, i) => zoneWindows(z.id, app).map(([s0, s1], j) => <path key={`${i}-${j}-${s0}`} d={arcPath(s0, s1, 78 - i * 8)} stroke={ZCOL[i]} strokeWidth="5" strokeLinecap="round" fill="none" />))}
        {flush && <path key={flushStart} className="drawin" d={arcPath(flushStart, flushStart + 20 / 60 + 0.15, 78 - 2 * 8)} stroke="#2BC4D0" strokeWidth="7" strokeLinecap="round" fill="none" style={{ filter: 'drop-shadow(0 0 4px #2BC4D0)' }} />}
        <line x1="110" y1="110" x2={110 + Math.cos(a) * 84} y2={110 + Math.sin(a) * 84} stroke="#E3B04B" strokeWidth="2" />
        <circle cx="110" cy="110" r="4" fill="#E3B04B" />
        <text x="110" y="132" textAnchor="middle" fontSize="11" fill="#A8987A" fontFamily="Manrope">
          {lang === 'ar' ? 'الآن' : 'now'} {nowS}
        </text>
        <style>{'.drawin{stroke-dasharray:60;stroke-dashoffset:60;animation:dr 1s .1s forwards}@keyframes dr{to{stroke-dashoffset:0}}@media (prefers-reduced-motion:reduce){.drawin{stroke-dasharray:none;stroke-dashoffset:0}}'}</style>
      </svg>
      <div className="dleg">
        {DATA.zones.map((z, i) => (
          <span key={z.id}><i style={{ background: ZCOL[i] }} />{t('zone')} {z.id}</span>
        ))}
        {flush && (
          <span style={{ color: 'var(--water)' }}>
            <i style={{ background: '#2BC4D0' }} />
            {t('flushL')} 02:{editing ? '30' : '00'}
          </span>
        )}
      </div>
    </>
  );
}

function Gauge({ value, max, color, glow, label, digits = 1 }: { value: number; max: number; color: string; glow?: boolean; label: string; digits?: number }) {
  return (
    <div className="gauge">
      <svg width="120" height="66" viewBox="0 0 120 66">
        <path d="M10 60 A50 50 0 0 1 110 60" fill="none" stroke="rgba(233,216,180,.1)" strokeWidth="9" strokeLinecap="round" />
        <path className="gfill" d="M10 60 A50 50 0 0 1 110 60" fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" pathLength={100} strokeDasharray="100" strokeDashoffset={100 - clamp((value / max) * 100, 0, 100)} style={glow ? { filter: 'drop-shadow(0 0 5px rgba(43,196,208,.6))' } : undefined} />
      </svg>
      <div className="v num">{value.toFixed(digits)}</div>
      <div className="eyebrow">{label}</div>
    </div>
  );
}

function LiveStrip() {
  const t = useT();
  const s = useApp();
  // refresh twice a second while visible (water EC drifts slightly, as in the prototype)
  const [, tick] = useState(0);
  useEffect(() => {
    if (s.screen !== 'control' && s.screen !== 'twin') return;
    const id = setInterval(() => tick(n => n + 1), 500);
    return () => clearInterval(id);
  }, [s.screen]);
  const flow = mainFlow(s);
  const live = s.sourceStatus === 'live' && s.live.waterEC_dSm != null;
  const ec = live ? s.live.waterEC_dSm! : DATA.sensors.waterEC + Math.sin(performance.now() / 3000) * 0.05;
  const nOpen = DATA.valves.filter(v => s.valves[v.id]).length;
  const run = pumpRunning(s);
  const used = s.litres.reduce((a, b) => a + b, 0);
  return (
    <div className="strip panel">
      <Gauge value={flow} max={50} color="#2BC4D0" glow label={t('mainFlow')} />
      <Gauge value={ec} max={8} color="#6FA84A" label={t('waterEC')} />
      <div>
        <div className="eyebrow">{t('valvesOpen')}</div>
        <div className="big num">
          <span>{nOpen}</span>
          <span style={{ fontSize: 14, color: 'var(--muted)' }}> / 6</span>
        </div>
        <div className="vdots">
          {DATA.valves.map(v => (
            <i key={v.id} className={s.valves[v.id] ? 'o' : ''} title={'V' + v.id}>{v.id}</i>
          ))}
        </div>
        <div className={'pump' + (run ? ' run' : '')}>
          <i />
          <span>{run ? t('running') : t('idle')}</span>
        </div>
      </div>
      <div style={{ justifyItems: 'stretch', textAlign: 'start' }}>
        <div className="eyebrow">{t('used')}</div>
        <div className="big num">
          <span>{fmt(used)}</span>{' '}
          <span style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 600 }}>/ <span>{fmt(DATA.sensors.targetToday)}</span> L</span>
        </div>
        <div className="usebar">
          <i style={{ width: clamp((used / DATA.sensors.targetToday) * 100, 0, 100) + '%' }} />
        </div>
      </div>
    </div>
  );
}
