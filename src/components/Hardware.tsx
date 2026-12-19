import { ART, FLOW_DIAGRAM } from '../hardware/art';
import { DEVICES } from '../hardware/devices';
import { useState } from 'react';
import { go, useApp, useT } from '../store';
import { HardwareLab } from './HardwareLab';

/** Hardware page: illustrations of the field kit behind Raiy and how it connects. */
export function Hardware() {
  const t = useT();
  const screen = useApp(s => s.screen);
  const lang = useApp(s => s.lang);
  const palms = useApp(s => s.palmCount);
  const on = screen === 'hardware';
  const [device, setDevice] = useState('controller');
  const view3d = (id: string) => {
    setDevice(id);
    document.getElementById('hwlab')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  return (
    <section className={'screen' + (on ? ' on' : '')} id="s-hardware" aria-hidden={!on}>
      <div className="ins">
        <div className="hwhead">
          <div>
            <div className="eyebrow">{t('hwEy')}</div>
            <h2>{t('hwH')}</h2>
            <div className="sample">{t('hwSub')}</div>
          </div>
          <button className="btn ghost" onClick={() => go('control')}>{t('hwBack')}</button>
        </div>
        <HardwareLab device={device} setDevice={setDevice} />
        <div className="card">
          <h3 style={{ marginBottom: 12 }}>{t('hwFlow')}</h3>
          <div className="hwflow" dangerouslySetInnerHTML={{ __html: FLOW_DIAGRAM }} />
        </div>
        <div className="hwgrid">
          {DEVICES.map(d => (
            <article key={d.id} className="hwcard">
              <div className="hwart" dangerouslySetInnerHTML={{ __html: ART[d.id] }} />
              <div className="hwbody">
                <div className="ph">
                  <h3>{d.name[lang]}</h3>
                  <span className="chip c-water num">× {d.qty === 'palms' ? palms : d.qty}</span>
                </div>
                <p>{d.role[lang]}</p>
                <div className="eyebrow">{t('hwSpec')}</div>
                <p className="spec">{d.spec[lang]}</p>
                <button className="btn ghost sm" style={{ justifySelf: 'start' }} onClick={() => view3d(d.id)}>{t('hwView3d')}</button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
