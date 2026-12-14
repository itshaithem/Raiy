import { go, setNight, useApp, useT } from '../store';
import { stopDemo } from '../demo';

export function TwinHud() {
  const t = useT();
  const screen = useApp(s => s.screen);
  const n = useApp(s => s.palmCount);
  const real = useApp(s => s.layoutRev > 0);
  return (
    <section className={'screen passthru' + (screen === 'twin' ? ' on' : '')} id="s-twin">
      <div className="hud-tl">
        <div className="eyebrow">{t('twinEy')}</div>
        <h2>{t('twinH').replace('{n}', String(n))}</h2>
        <div style={{ fontSize: 14, color: 'var(--muted)' }}>
          {t('twinSub')}
          {real && <> · <span style={{ color: 'var(--water)' }}>{t('realFarm')}</span></>}
        </div>
        <div className="legend">
          <span className="chip c-healthy">{t('healthy')}</span>
          <span className="chip c-stressed">{t('stressed')}</span>
          <span className="chip c-salt">{t('salt')}</span>
          <span className="chip c-water">{t('flowing')}</span>
        </div>
      </div>
      <div className="hud-b">
        <span className="hint">{t('hint')}</span>
        <button className="btn gold" onClick={() => { stopDemo(); go('control'); }}>
          {t('openCtl')}
        </button>
      </div>
    </section>
  );
}

export function DayNightToggle() {
  const t = useT();
  const screen = useApp(s => s.screen);
  const night = useApp(s => s.night);
  return (
    <div className="hud-tr" id="dn" style={{ position: 'fixed', zIndex: 6, display: screen === 'twin' || screen === 'control' ? 'flex' : 'none' }}>
      <div className="seg">
        <button className={night ? '' : 'on'} onClick={() => setNight(false)}>{t('day')}</button>
        <button className={night ? 'on' : ''} onClick={() => setNight(true)}>{t('night')}</button>
      </div>
    </div>
  );
}
