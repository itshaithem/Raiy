import { useEffect, useRef } from 'react';
import { useApp, useT } from '../store';
import { locateLeak } from '../lib/actions';
import { DEMO_MS, demoStart, stopDemo } from '../demo';
import { clamp } from '../lib/util';

/** Leak alert toast with "Locate in 3D". */
export function Toast() {
  const t = useT();
  const on = useApp(s => s.toast);
  return (
    <div id="toast" className={on ? 'on' : ''}>
      {on && (
        <div className="alert crit" role="alert">
          <span className="ad" />
          <div>
            <div className="at">{t('a_leak_t')}</div>
            <div className="ab">{t('a_leak_b')}</div>
          </div>
          <button className="btn gold sm" onClick={() => { stopDemo(); locateLeak(); }}>{t('locate')}</button>
        </div>
      )}
    </div>
  );
}

/** Demo caption bar with step number, text and 60 s progress. */
export function Caption() {
  const t = useT();
  const demo = useApp(s => s.demo);
  const n = useApp(s => s.caption);
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!demo) return;
    let raf = 0;
    const f = () => {
      if (bar.current) bar.current.style.width = clamp(((performance.now() - demoStart()) / DEMO_MS) * 100, 0, 100) + '%';
      raf = requestAnimationFrame(f);
    };
    f();
    return () => cancelAnimationFrame(raf);
  }, [demo]);
  return (
    <div id="cap" role="status" className={demo && n ? 'on' : ''}>
      <div id="capN">{n || 1}</div>
      <div id="capT">{n ? t('c' + n) : ''}</div>
      <button className="btn ghost sm" onClick={stopDemo}>{t('stop')}</button>
      <div id="capBar"><i ref={bar} /></div>
    </div>
  );
}
