import { useLayoutEffect, useRef } from 'react';
import { create } from 'zustand';
import { DATA } from '../data';
import { PALMS } from '../lib/layout';
import { ecColor, fmt } from '../lib/util';
import { linePalms, useApp, useT, valveFlow } from '../store';

type Tip = { kind: 'palm' | 'valve' | 'palmValve' | null; id: number; x: number; y: number };
const useTip = create<Tip>(() => ({ kind: null, id: 0, x: 0, y: 0 }));

export const showPalmTip = (id: number, x: number, y: number) => useTip.setState({ kind: 'palm', id, x, y });
export const showValveTip = (id: number, x: number, y: number) => useTip.setState({ kind: 'valve', id, x, y });
export const showPalmValveTip = (id: number, x: number, y: number) => useTip.setState({ kind: 'palmValve', id, x, y });
export const hideTip = () => useTip.getState().kind && useTip.setState({ kind: null });

export function Tooltip() {
  const t = useT();
  const tip = useTip();
  const litres = useApp(s => s.litres);
  const valves = useApp(s => s.valves);
  const app = useApp();
  const screen = useApp(s => s.screen);
  const ref = useRef<HTMLDivElement>(null);
  const on = tip.kind && (screen === 'twin' || screen === 'control');

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !on) return;
    const w = 240, h = el.offsetHeight || 170;
    let L = tip.x + 18, Tp = tip.y - h - 14;
    if (L + w > innerWidth - 8) L = tip.x - w - 18;
    if (Tp < 70) Tp = tip.y + 18;
    el.style.left = L + 'px';
    el.style.top = Tp + 'px';
  });

  let body = null;
  if (tip.kind === 'palm') {
    const p = PALMS[tip.id];
    const z = DATA.zones[p.zone - 1];
    body = (
      <>
        <div className="tiph">
          <b>{t('palm')} {p.id}</b>
          <span className={'chip c-' + z.status}>{t(z.status)}</span>
        </div>
        <div className="kv">
          <span>{t('zone')}</span><span>{t('zone')} {p.zone}</span>
          <span>{t('litresToday')}</span><span style={{ color: 'var(--water)' }}>{fmt(p.litres * (litres[p.zone - 1] / z.litres))} L</span>
          <span>{t('moisture')}</span><span>{p.moist}%</span>
          <span>{t('salinity')}</span><span style={{ color: ecColor(p.ec) }}>{p.ec} dS/m</span>
          <span>{t('healthS')}</span><span>{p.health} / 100</span>
          <span>{t('palmValve')}</span>
          <span style={{ color: app.palmValves[p.i] === false ? 'var(--coral)' : 'var(--water)' }}>{app.palmValves[p.i] === false ? t('closed') : t('open')}</span>
        </div>
      </>
    );
  } else if (tip.kind === 'palmValve') {
    const p = PALMS[tip.id], o = app.palmValves[p.i] !== false;
    body = (
      <>
        <div className="tiph">
          <b>{t('palmValve')} · {p.id}</b>
          <span className={'chip ' + (o ? 'c-water' : 'c-salt')}>{o ? t('open') : t('closed')}</span>
        </div>
        <div className="kv">
          <span>{t('line')}</span><span>{t('line')} {p.line} · V{p.line}</span>
          <span>{t('zone')}</span><span>{t('zone')} {p.zone}</span>
        </div>
        <div style={{ marginTop: 8, fontSize: 12, color: 'var(--gold)' }}>{t('clickToggle')}</div>
      </>
    );
  } else if (tip.kind === 'valve') {
    const v = DATA.valves[tip.id - 1], o = valves[tip.id];
    body = (
      <>
        <div className="tiph">
          <b>{t('valveL')} V{tip.id}</b>
          <span className={'chip ' + (o ? 'c-water' : '')} style={o ? undefined : { color: 'var(--muted)' }}>{o ? t('open') : t('closed')}</span>
        </div>
        <div className="kv">
          <span>{t('line')}</span><span>{t('line')} {v.line}</span>
          <span>{t('zone')}</span><span>{t('zone')} {v.zone}</span>
          <span>Flow</span><span style={{ color: 'var(--water)' }}>{valveFlow(tip.id, app).toFixed(1)} L/min</span>
          <span>{t('palmValves')}</span><span>{(() => { const c = linePalms(v.line, app); return `${c.open} / ${c.all}`; })()}</span>
        </div>
        <div style={{ marginTop: 8, fontSize: 12, color: 'var(--gold)' }}>{t('clickDetails')}</div>
      </>
    );
  }
  return (
    <div id="tip" ref={ref} className={on ? 'on' : ''}>
      {body}
    </div>
  );
}
