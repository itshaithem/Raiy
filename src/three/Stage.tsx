import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { t, useApp, useT } from '../store';

// three.js + react-three-fiber load only when the twin is first opened.
const Scene3D = lazy(() => import('./Scene3D'));

const hasWebGL = (() => {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
})();

/** If the 3D scene throws (driver issue, lost context…) the rest of the app keeps working. */
class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(e: unknown) {
    console.error('[Raiy] 3D scene failed', e);
    useApp.setState({ banner: { kind: 'error', key: 'err3d' } });
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function Loading() {
  const tt = useT();
  return (
    <div className="loading3d" role="status">
      <div>
        <span className="spin" aria-hidden="true" />
        {tt('loading3d')}
      </div>
    </div>
  );
}

/** Full-screen 3D stage. Mounted the first time the twin is opened, then kept alive. */
export function Stage() {
  const screen = useApp(s => s.screen);
  const visible = screen === 'twin' || screen === 'control';
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!visible) return;
    if (!hasWebGL) {
      useApp.setState({ banner: { kind: 'error', key: 'errWebgl' } });
      return;
    }
    setMounted(true);
  }, [visible]);
  // warm the chunk while the user is on the Detect screen
  useEffect(() => {
    if (screen === 'detect' && hasWebGL) void import('./Scene3D');
  }, [screen]);

  return (
    <>
      <div id="stage" aria-label={t('twinEy')}>
        {mounted && (
          <Guard>
            <Suspense fallback={null}>
              <Scene3D visible={visible} onReady={() => setReady(true)} />
            </Suspense>
          </Guard>
        )}
      </div>
      {visible && hasWebGL && !ready && <Loading />}
    </>
  );
}
