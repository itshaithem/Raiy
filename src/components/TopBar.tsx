import { go, SCREENS, toggleLang, useApp, useT } from '../store';
import { playDemo, stopDemo } from '../demo';

export function TopBar() {
  const t = useT();
  const screen = useApp(s => s.screen);
  const lang = useApp(s => s.lang);
  const demo = useApp(s => s.demo);
  const status = useApp(s => s.sourceStatus);
  const badge = status === 'live' ? 'Live data' : status === 'connecting' ? 'Connecting…' : 'Demo data';
  const badgeAr = status === 'live' ? 'بيانات مباشرة' : status === 'connecting' ? 'جارٍ الاتصال…' : 'بيانات تجريبية';
  return (
    <header id="top">
      <button className="brand" aria-label="Raiy home" onClick={() => { stopDemo(); go('landing'); }}>
        Raiy <b>ري</b>
      </button>
      <nav className="steps">
        {SCREENS.map((s, i) => (
          <button key={s} className={'pill' + (screen === s ? ' on' : '')} onClick={() => { stopDemo(); go(s); }}>
            <i>{i + 1}</i>
            <span>{t('n' + (i + 1))}</span>
          </button>
        ))}
      </nav>
      <div className="tright">
        <span className={'srcb ' + status} role="status" title={lang === 'ar' ? badgeAr : badge}>
          <i />
          <span>{lang === 'ar' ? badgeAr : badge}</span>
        </span>
        <button className={'btn ghost sm' + (screen === 'hardware' ? ' on' : '')} id="hwBtn" aria-pressed={screen === 'hardware'} onClick={() => { stopDemo(); go('hardware'); }}>
          ⚙<span>{t('hardware')}</span>
        </button>
        <button className="btn ghost sm" id="lang" onClick={toggleLang}>
          {lang === 'ar' ? 'English' : 'العربية'}
        </button>
        <button className="btn gold sm" id="playBtn" disabled={demo} onClick={() => void playDemo()}>
          ▶ <span>{t('play')}</span>
        </button>
      </div>
    </header>
  );
}
