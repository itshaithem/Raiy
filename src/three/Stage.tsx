import { lazy, Suspense, useEffect, useState } from 'react';
import { useApp } from '../store';

// three.js + react-three-fiber load only when the twin is first opened.
const Scene3D = lazy(() => import('./Scene3D'));

/** Full-screen 3D stage. Mounted the first time the twin is opened, then kept alive. */
export function Stage() {
  const screen = useApp(s => s.screen);
  const visible = screen === 'twin' || screen === 'control';
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    if (visible) setMounted(true);
  }, [visible]);
  // warm the chunk while the user is on the Detect screen
  useEffect(() => {
    if (screen === 'detect') void import('./Scene3D');
  }, [screen]);

  return (
    <div id="stage" aria-label="3D farm">
      {mounted && (
        <Suspense fallback={null}>
          <Scene3D visible={visible} />
        </Suspense>
      )}
    </div>
  );
}
