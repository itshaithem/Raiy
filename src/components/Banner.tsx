import { setBanner, useApp, useT } from '../store';

/** App-level error / notice (3D unavailable, controller did not confirm, …). */
export function Banner() {
  const t = useT();
  const b = useApp(s => s.banner);
  if (!b) return null;
  return (
    <div id="banner" className={b.kind} role={b.kind === 'error' ? 'alert' : 'status'}>
      <span className="ad" />
      <span>{t(b.key)}</span>
      <button className="btn ghost sm" onClick={() => setBanner(null)}>{t('dismiss')}</button>
    </div>
  );
}
