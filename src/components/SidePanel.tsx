import { DATA } from '../data';
import { PALMS } from '../lib/layout';
import { ecColor, fmt } from '../lib/util';
import { closeSide, setValve, useApp, useT } from '../store';
import { stopDemo } from '../demo';

/** Palm or zone details, slides in from the end edge. */
export function SidePanel() {
  const t = useT();
  const s = useApp();
  const on = s.selZone > 0;
  let body = null;
  if (on) {
    const z = DATA.zones[s.selZone - 1];
    const p = s.selPalm != null ? PALMS[s.selPalm] : null;
    const live = s.sourceStatus === 'live' ? s.live.zones[z.id] : undefined;
    const vs = DATA.valves.filter(v => (p ? v.line === p.line : v.zone === z.id));
    const switches = vs.map(v => (
      <div key={v.id} className="tg" style={{ marginTop: 2 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
          <span className={'vid' + (s.valves[v.id] ? ' o' : '')}>V{v.id}</span>
          {t('line')} {v.line} · {s.valves[v.id] ? t('open') : t('closed')}
        </span>
        <button className="sw" role="switch" aria-checked={s.valves[v.id]} aria-label={`${t('valveL')} V${v.id}`} onClick={() => { stopDemo(); setValve(v.id, !s.valves[v.id]); }} />
      </div>
    ));
    const litres = p ? p.litres * (s.litres[p.zone - 1] / z.litres) : s.litres[z.id - 1];
    const moist = p ? p.moist : live?.moisture ?? z.moisture;
    const ec = p ? p.ec : live?.ec ?? z.ec;
    const n = PALMS.filter(q => q.zone === z.id).length;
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
    <aside id="side" className={'panel' + (on ? ' on' : '')} aria-live="polite">
      {body}
    </aside>
  );
}
