import { useRef } from 'react';
import { DATA } from '../data';
import { PALMS } from '../lib/layout';
import { ecColor, fmt } from '../lib/util';
import { closeSide, linePalms, setLinePalms, setPalmValve, setValve, useApp, useT, type AppState } from '../store';
import { stopDemo } from '../demo';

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

/** Palm or zone details, slides in from the end edge. Keeps its content while sliding out. */
export function SidePanel() {
  const t = useT();
  const live = useApp();
  const on = live.selZone > 0;
  // keep showing the last selection while the panel slides away
  const last = useRef<AppState>(live);
  if (on) last.current = live;
  const s = on ? live : { ...last.current, valves: live.valves, palmValves: live.palmValves, litres: live.litres, pending: live.pending };

  let body = null;
  if (s.selZone > 0) {
    const z = DATA.zones[s.selZone - 1];
    const p = s.selPalm != null ? PALMS[s.selPalm] : null;
    const liveZ = s.sourceStatus === 'live' ? s.live.zones[z.id] : undefined;
    const vs = DATA.valves.filter(v => (p ? v.line === p.line : v.zone === z.id));
    const switches = vs.map(v => {
      const pend = s.pending['v' + v.id];
      const c = linePalms(v.line, s);
      return (
        <div key={v.id} style={{ display: 'grid', gap: 2 }}>
          <div className="tg" style={{ marginTop: 2 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
              <span className={'vid' + (s.valves[v.id] ? ' o' : '')}>V{v.id}</span>
              {t('line')} {v.line} · {stateWord(t, s.valves[v.id], pend)}
            </span>
            <ValveSwitch on={s.valves[v.id]} pending={pend} label={`${t('valveL')} V${v.id}`} onToggle={() => setValve(v.id, !s.valves[v.id])} />
          </div>
          {!p && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span className={'pvn' + (c.open < c.all ? ' closed' : '')}>
                {c.open} / {c.all} {t('palmValves')}
              </span>
              <span className="linectl">
                <button className="btn ghost sm" disabled={c.open === c.all} onClick={() => { stopDemo(); setLinePalms(v.line, true); }}>{t('openAll')}</button>
                <button className="btn ghost sm" disabled={c.open === 0} onClick={() => { stopDemo(); setLinePalms(v.line, false); }}>{t('closeAll')}</button>
              </span>
            </div>
          )}
        </div>
      );
    });
    const litres = p ? (s.palmValves[p.i] === false ? 0 : 1) * p.litres * (s.litres[p.zone - 1] / z.litres) : s.litres[z.id - 1];
    const moist = p ? p.moist : liveZ?.moisture ?? z.moisture;
    const ec = p ? p.ec : liveZ?.ec ?? z.ec;
    const n = PALMS.filter(q => q.zone === z.id).length;
    const pvOpen = p ? s.palmValves[p.i] !== false : true;
    const pvPend = p ? s.pending['p' + p.i] : undefined;
    body = (
      <>
        <div className="ph">
          <div>
            <div className="eyebrow">{p ? t('palm') : t('zoneInfo')}</div>
            <h3 style={{ margin: 0, fontSize: 22 }}>{p ? p.id : `${t('zone')} ${z.id}`}</h3>
          </div>
          <button className="xbtn" aria-label={t('close')} onClick={closeSide}>✕</button>
        </div>
        <div>
          <span className={'chip c-' + z.status}>{t(z.status)}</span>{' '}
          <span style={{ fontSize: 13, color: 'var(--muted)' }}>
            {p ? `· ${t('zone')} ${z.id} · ${t('line')} ${p.line}` : `· ${n} ${t('palmsN')} · ${t('lines')} ${z.lines.join(', ')}`}
          </span>
        </div>
        {p && (
          <div className="pv">
            <div className="tg">
              <div>
                <b>{t('palmValve')}</b>
                <div className={'pvst' + (pvPend != null ? ' pend' : '')} style={{ color: pvPend != null ? undefined : pvOpen ? 'var(--water)' : 'var(--coral)' }}>
                  {stateWord(t, pvOpen, pvPend)}
                </div>
              </div>
              <ValveSwitch on={pvOpen} pending={pvPend} label={`${t('palmValve')} ${p.id}`} onToggle={() => setPalmValve(p.i, !pvOpen)} />
            </div>
            <div className="pvn">{t('palmValveHint')}</div>
          </div>
        )}
        <div className="readings">
          <div><div className="eyebrow">{t('litresToday')}</div><b className="num" style={{ color: 'var(--water)' }}>{fmt(litres)} L</b></div>
          <div><div className="eyebrow">{t('moisture')}</div><b className="num">{moist}%</b></div>
          <div><div className="eyebrow">{t('salinity')}</div><b className="num" style={{ color: ecColor(ec) }}>{ec}</b></div>
          <div><div className="eyebrow">{t('healthS')}</div><b className="num">{p ? p.health : z.health}</b></div>
        </div>
        {switches}
      </>
    );
  }
  return (
    <aside id="side" className={'panel' + (on ? ' on' : '')} aria-live="polite" aria-hidden={!on}>
      {body}
    </aside>
  );
}
