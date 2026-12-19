import { useEffect } from 'react';
import { go, setMoveMode, setNight, useApp, useT } from '../store';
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
  const moveMode = useApp(s => s.moveMode);
  const demo = useApp(s => s.demo);
  const on3d = screen === 'twin' || screen === 'control';
  useEffect(() => {
    if (!moveMode) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setMoveMode(false);
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [moveMode]);
  return (
    <>
    {on3d && moveMode && (
      <div className="movebar" role="status">
        <span className="spin" aria-hidden="true" style={{ animation: 'none', borderColor: 'var(--gold)' }} />
        <span>{t('movePalmsHint')}</span>
        <button className="btn gold sm" onClick={() => setMoveMode(false)}>{t('moveDone')}</button>
      </div>
    )}
    <div className="hud-tr" id="dn" style={{ position: 'fixed', zIndex: 6, display: on3d ? 'flex' : 'none' }}>
      <button
        className={'btn sm ' + (moveMode ? 'gold' : 'ghost') + ' movebtn'}
        aria-pressed={moveMode}
        disabled={demo}
        onClick={() => { stopDemo(); setMoveMode(!moveMode); }}
      >
        ✥ {t('movePalms')}
      </button>
      <div className="seg">
        <button className={night ? '' : 'on'} onClick={() => setNight(false)}>{t('day')}</button>
        <button className={night ? 'on' : ''} onClick={() => setNight(true)}>{t('night')}</button>
      </div>
    </div>
    </>
  );
}
