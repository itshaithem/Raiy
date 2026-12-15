import { useEffect, useRef, useState } from 'react';
import { DATA } from '../data';
import { PALMS, type Palm } from '../lib/layout';
import { ecColor } from '../lib/util';
import { hhmm, lineStats, nextRun, NOW_H, palmStats } from '../lib/water';
import { selectValveFly } from '../lib/actions';
import { cancelTimedRun, closeSide, linePalms, setLinePalms, setPalmValve, setValve, startTimedRun, useApp, useT, type AppState } from '../store';
import { stopDemo } from '../demo';
import { Bars, Flow24, WaterRing } from './WaterViz';

/** A switch that shows "Opening…/Closing…" while the live controller has not confirmed yet. */
export function ValveSwitch({ on, pending, label, onToggle }: { on: boolean; pending?: boolean; label: string; onToggle: () => void }) {
  return (
    <button
      className="sw"
      role="switch"
      aria-checked={pending ?? on}
      aria-busy={pending != null}
      aria-label={label}
      disabled={pending != null}
      onClick={() => {
        stopDemo();
        onToggle();
      }}
    />
  );
}

export function stateWord(t: (k: string) => string, on: boolean, pending?: boolean) {
  if (pending != null) return pending ? t('opening') : t('closing');
  return on ? t('open') : t('closed');
}

type T = (k: string) => string;

function Head({ t, eyebrow, title, chip }: { t: T; eyebrow: string; title: string; chip?: React.ReactNode }) {
  return (
    <div className="ph">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h3 style={{ margin: 0, fontSize: 22 }}>{title}</h3>
        {chip}
      </div>
      <button className="xbtn" aria-label={t('close')} onClick={closeSide}>✕</button>
    </div>
  );
}

function Stat({ label, value, unit, color }: { label: string; value: string; unit?: string; color?: string }) {
  return (
    <div className="stat">
      <div className="eyebrow">{label}</div>
      <b className="num" style={color ? { color } : undefined}>
        {value}
        {unit && <small> {unit}</small>}
      </b>
    </div>
  );
}

function useCountdown(end?: number) {
  const [, tick] = useState(0);
  useEffect(() => {
    if (!end) return;
    const id = setInterval(() => tick(n => n + 1), 1000);
    return () => clearInterval(id);
  }, [end]);
  if (!end) return null;
  const s = Math.max(0, Math.round((end - Date.now()) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/* ---------------- line valve V1–V6 ---------------- */
function ValveCard({ s, t, id }: { s: AppState; t: T; id: number }) {
  const st = lineStats(id, s);
  const open = s.valves[id];
  const pend = s.pending['v' + id];
  const left = useCountdown(s.timers[id]);
  const nr = nextRun(st.line, s);
  const nextW = nr.at, tomorrow = nr.tomorrow;
  const closedFlags = st.palms.slice().sort((a, b) => a.x - b.x).map(p => s.palmValves[p.i] === false);
  return (
    <>
      <Head
        t={t}
        eyebrow={`${t('valveL')} · ${t('zone')} ${st.zone}`}
        title={`V${id} · ${t('line')} ${st.line}`}
        chip={<span className={'chip ' + (open ? 'c-water' : '')} style={{ marginTop: 6, ...(open ? {} : { color: 'var(--muted)' }) }}>{stateWord(t, open, pend)}</span>}
      />
      <div className="vhero">
        <WaterRing value={st.litresToday} target={st.target} label={t('litresToday')} />
        <div className="vside">
          <Stat label={t('flowNow')} value={st.flowNow.toFixed(1)} unit="L/min" color={open ? 'var(--water)' : undefined} />
          <Stat label={t('pressure')} value={st.pressure.toFixed(1)} unit="bar" />
          <Stat label={t('palmValves')} value={`${st.openPalms}/${st.palms.length}`} color={st.openPalms < st.palms.length ? 'var(--coral)' : undefined} />
        </div>
      </div>
      <div className="tg vctl">
        <span style={{ fontWeight: 800 }}>{open ? t('lineOpen') : t('lineClosed')}</span>
        <ValveSwitch on={open} pending={pend} label={`${t('valveL')} V${id}`} onToggle={() => { cancelTimedRun(id); setValve(id, !open); }} />
      </div>
      <div className="runfor">
        {left ? (
          <>
            <span className="num" style={{ color: 'var(--water)', fontWeight: 800 }}>{t('closesIn')} {left}</span>
            <button className="btn ghost sm" onClick={() => cancelTimedRun(id)}>{t('cancelTimer')}</button>
          </>
        ) : (
          <>
            <span className="eyebrow">{t('runFor')}</span>
            {[15, 30, 60].map(m => (
              <button key={m} className="btn ghost sm" onClick={() => { stopDemo(); startTimedRun(id, m); }}>{m} {t('min')}</button>
            ))}
          </>
        )}
      </div>
      <div className="vsec">
        <div className="ph"><span className="eyebrow">{t('flow24')}</span><span className="pvn">{t('ratedFlow')} {st.ratedFlow.toFixed(1)} L/min</span></div>
        <Flow24 profile={st.profile} now={NOW_H} max={st.ratedFlow * 1.2} label={t('flow24')} />
        <div className="pvn">
          {t('nextRun')}: <b style={{ color: 'var(--sand)' }}>{tomorrow ? t('tomorrow') + ' ' : ''}{hhmm(nextW)}</b>
        </div>
      </div>
      <div className="vsec">
        <div className="ph"><span className="eyebrow">{t('perPalm')}</span><span className="pvn">{t('westEast')}</span></div>
        <Bars values={st.perPalm} closed={closedFlags} height={40} />
        <div className="linectl" style={{ justifyContent: 'flex-end' }}>
          <button className="btn ghost sm" disabled={st.openPalms === st.palms.length} onClick={() => { stopDemo(); setLinePalms(st.line, true); }}>{t('openAll')}</button>
          <button className="btn ghost sm" disabled={st.openPalms === 0} onClick={() => { stopDemo(); setLinePalms(st.line, false); }}>{t('closeAll')}</button>
        </div>
      </div>
    </>
  );
}

/* ---------------- one palm ---------------- */
function PalmCard({ s, t, p }: { s: AppState; t: T; p: Palm }) {
  const z = DATA.zones[p.zone - 1];
  const ps = palmStats(p, s);
  const pend = s.pending['p' + p.i];
  const days = (s.lang === 'ar' ? DATA.weekly.daysAr : DATA.weekly.days).map(d => d.slice(0, s.lang === 'ar' ? 3 : 2));
  return (
    <>
      <Head
        t={t}
        eyebrow={t('palm')}
        title={p.id}
        chip={<div style={{ marginTop: 6 }}><span className={'chip c-' + z.status}>{t(z.status)}</span> <span className="pvn">· {t('zone')} {z.id} · {t('line')} {p.line}</span></div>}
      />
      <div className="vhero">
        <WaterRing value={ps.litresToday} target={ps.target} label={t('litresToday')} />
        <div className="vside">
          <Stat label={t('moisture')} value={String(p.moist)} unit="%" />
          <Stat label={t('salinity')} value={String(p.ec)} unit="dS/m" color={ecColor(p.ec)} />
          <Stat label={t('healthS')} value={String(p.health)} unit="/ 100" />
        </div>
      </div>
      <div className="pv">
        <div className="tg">
          <div>
            <b>{t('palmValve')}</b>
            <div className={'pvst' + (pend != null ? ' pend' : '')} style={{ color: pend != null ? undefined : ps.open ? 'var(--water)' : 'var(--coral)' }}>
              {stateWord(t, ps.open, pend)} · {ps.open ? `${ps.dripLph.toFixed(1)} L/h` : t('skipped')}
            </div>
          </div>
          <ValveSwitch on={ps.open} pending={pend} label={`${t('palmValve')} ${p.id}`} onToggle={() => setPalmValve(p.i, !ps.open)} />
        </div>
        <div className="pvn">{t('palmValveHint')}</div>
      </div>
      <div className="vsec">
        <div className="ph"><span className="eyebrow">{t('last7')}</span><span className="pvn">L</span></div>
        <Bars values={ps.week} highlight={6} labels={days} height={46} />
        <div className="pvn">
          {ps.last && <>{t('lastWatered')}: <b style={{ color: 'var(--sand)' }}>{hhmm(ps.last[0])}–{hhmm(ps.last[1])}</b> · </>}
          {t('nextRun')}: <b style={{ color: 'var(--sand)' }}>{ps.next.tomorrow ? t('tomorrow') + ' ' : ''}{hhmm(ps.next.at)}</b>
        </div>
      </div>
      <button className="btn ghost sm" onClick={() => { stopDemo(); selectValveFly(p.line); }}>{t('viewValve')} V{p.line} →</button>
    </>
  );
}

/* ---------------- zone overview ---------------- */
function ZoneCard({ s, t, zid }: { s: AppState; t: T; zid: number }) {
  const z = DATA.zones[zid - 1];
  const liveZ = s.sourceStatus === 'live' ? s.live.zones[z.id] : undefined;
  const n = PALMS.filter(q => q.zone === z.id).length;
  const target = (DATA.sensors.targetToday * n) / Math.max(1, PALMS.length);
  const moist = liveZ?.moisture ?? z.moisture, ec = liveZ?.ec ?? z.ec;
  return (
    <>
      <Head
        t={t}
        eyebrow={t('zoneInfo')}
        title={`${t('zone')} ${z.id}`}
        chip={<div style={{ marginTop: 6 }}><span className={'chip c-' + z.status}>{t(z.status)}</span> <span className="pvn">· {n} {t('palmsN')}</span></div>}
      />
      <div className="vhero">
        <WaterRing value={s.litres[z.id - 1]} target={target} label={t('litresToday')} />
        <div className="vside">
          <Stat label={t('moisture')} value={String(moist)} unit="%" />
          <Stat label={t('salinity')} value={String(ec)} unit="dS/m" color={ecColor(ec)} />
          <Stat label={t('healthS')} value={String(z.health)} unit="/ 100" />
        </div>
      </div>
      {DATA.valves.filter(v => v.zone === z.id).map(v => {
        const pend = s.pending['v' + v.id];
        const c = linePalms(v.line, s);
        return (
          <div key={v.id} className="zrow">
            <button className="zlink" onClick={() => { stopDemo(); selectValveFly(v.id); }}>
              <span className={'vid' + (s.valves[v.id] ? ' o' : '')}>V{v.id}</span>
              <span>
                <b>{t('line')} {v.line}</b>
                <span className={'pvn' + (c.open < c.all ? ' closed' : '')} style={{ display: 'block' }}>{c.open}/{c.all} {t('palmValves')} · {t('details')} →</span>
              </span>
            </button>
            <ValveSwitch on={s.valves[v.id]} pending={pend} label={`${t('valveL')} V${v.id}`} onToggle={() => setValve(v.id, !s.valves[v.id])} />
          </div>
        );
      })}
    </>
  );
}

/** Valve, palm or zone details; slides in from the end edge and keeps its content while sliding out. */
export function SidePanel() {
  const t = useT();
  const live = useApp();
  const on = live.selZone > 0;
  const last = useRef<AppState>(live);
  if (on) last.current = live;
  const s: AppState = on ? live : { ...live, selZone: last.current.selZone, selPalm: last.current.selPalm, selValve: last.current.selValve };
  let body = null;
  if (s.selValve != null) body = <ValveCard s={s} t={t} id={s.selValve} />;
  else if (s.selPalm != null && PALMS[s.selPalm]) body = <PalmCard s={s} t={t} p={PALMS[s.selPalm]} />;
  else if (s.selZone > 0) body = <ZoneCard s={s} t={t} zid={s.selZone} />;
  return (
    <aside id="side" className={'panel' + (on ? ' on' : '')} aria-live="polite" aria-hidden={!on}>
      {body}
    </aside>
  );
}

