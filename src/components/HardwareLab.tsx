import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import { DEVICES } from '../hardware/devices';
import { PARTS } from '../hardware/parts';
import { useApp, useT } from '../store';
import { bus } from '../lib/bus';

// three.js scene for the lab loads only when the Hardware page is opened
const Lab3D = lazy(() => import('../hardware/Lab3D'));

const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

class Guard extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(e: unknown) {
    console.error('[Raiy] hardware 3D failed', e);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** 3D hardware lab: turn, flip, take apart and move the parts of every device. */
export function HardwareLab({ device, setDevice }: { device: string; setDevice: (id: string) => void }) {
  const t = useT();
  const lang = useApp(s => s.lang);
  const on = useApp(s => s.screen === 'hardware');
  const palms = useApp(s => s.palmCount);
  const [explode, setExplode] = useState(false);
  const [flip, setFlip] = useState(0);
  const [auto, setAuto] = useState(!reduced);
  const [reset, setReset] = useState(0);
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => {
    setExplode(false);
    setSel(null);
    setFlip(0);
  }, [device]);
  const onInteract = useCallback(() => setAuto(false), []);
  // the demo drives the lab through the bus
  useEffect(() => {
    bus.hw = {
      device: id => {
        setDevice(id);
        setAuto(true);
      },
      explode: setExplode,
      select: setSel,
    };
    return () => {
      bus.hw = null;
    };
  }, [setDevice]);
  const d = DEVICES.find(x => x.id === device)!;
  const parts = PARTS[device];
  const part = parts.find(p => p.id === sel);

  return (
    <div className="card hwlab" id="hwlab">
      <div className="ph" style={{ alignItems: 'flex-start' }}>
        <div>
          <h3 style={{ margin: 0 }}>{t('hw3dH')}</h3>
          <div className="sample" style={{ marginTop: 4 }}>{t('hw3dSub')}</div>
        </div>
      </div>
      <div className="hwtabs" role="tablist" aria-label={t('hardware')}>
        {DEVICES.map(x => (
          <button key={x.id} role="tab" aria-selected={x.id === device} className={x.id === device ? 'on' : ''} onClick={() => setDevice(x.id)}>
            {x.name[lang]}
          </button>
        ))}
      </div>
      <div className="hwlabbody">
        <div className="hw3d">
          {on && (
            <Guard fallback={<div className="hw3dmsg">{t('hw3dErr')}</div>}>
              <Suspense fallback={<div className="hw3dmsg"><span className="spin" aria-hidden="true" />{t('hw3dLoading')}</div>}>
                <Lab3D device={device} explode={explode} flip={flip} auto={auto} reset={reset} sel={sel} lang={lang} onSelect={setSel} onInteract={onInteract} />
              </Suspense>
            </Guard>
          )}
          <div className="hwhint">{t('hwHint')}</div>
          <div className="hwctl">
            <button className="btn gold sm" aria-pressed={explode} onClick={() => setExplode(v => !v)}>{explode ? t('hwAssemble') : t('hwExplode')}</button>
            <button className="btn ghost sm" onClick={() => { setFlip(f => f + 1); setAuto(false); }}>⟲ {t('hwFlip')}</button>
            <button className={'btn ghost sm' + (auto ? ' on' : '')} aria-pressed={auto} onClick={() => setAuto(a => !a)}>{t('hwSpin')}</button>
            <button className="btn ghost sm" onClick={() => setReset(r => r + 1)}>{t('hwResetParts')}</button>
          </div>
        </div>
        <aside className="hwinfo">
          <div className="ph">
            <h3 style={{ margin: 0 }}>{d.name[lang]}</h3>
            <span className="chip c-water num">× {d.qty === 'palms' ? palms : d.qty}</span>
          </div>
          <p>{d.role[lang]}</p>
          <p className="spec">{d.spec[lang]}</p>
          <div className="eyebrow">{t('hwParts')}</div>
          <div className="hwparts">
            {parts.map(p => (
              <button key={p.id} className={p.id === sel ? 'on' : ''} aria-pressed={p.id === sel} onClick={() => setSel(p.id === sel ? null : p.id)}>
                {p.name[lang]}
              </button>
            ))}
          </div>
          <div className={'hwpart' + (part ? ' on' : '')} aria-live="polite">
            {part ? (
              <>
                <b>{part.name[lang]}</b>
                <span>{part.what[lang]}</span>
              </>
            ) : (
              <span className="pvn">{t('hwPickPart')}</span>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
