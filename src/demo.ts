/* The 10-step, 60-second captioned demo (same story and timings as the prototype's playBtn handler). */
import { flyTo, bus } from './lib/bus';
import { THINK_MS } from './components/AiThinking';
import { lineZ, PX, PZ } from './lib/layout';
import { sleep } from './lib/util';
import { locateLeak } from './lib/actions';
import { acceptFlush, go, resetAll, setSmart, setValve, triggerLeak, useApp } from './store';

export const DEMO_MS = 80000;
let tok = 0;
let t0 = 0;
export const demoStart = () => t0;

export function stopDemo() {
  if (!useApp.getState().demo) return;
  tok++;
  useApp.setState({ demo: false, caption: 0, thinking: false });
}

const caption = (i: number) => useApp.setState({ caption: i });

export async function playDemo() {
  stopDemo();
  const my = ++tok;
  t0 = performance.now();
  useApp.setState({ demo: true });
  const w = async (ms: number) => {
    await sleep(ms);
    if (my !== tok) throw 0;
  };
  try {
    resetAll();
    useApp.setState({ demo: true, moveMode: false });
    bus.resetMap?.();
    go('landing');
    caption(1);
    await w(2200);
    await new Promise<void>(r => (bus.zoomGlobe ? bus.zoomGlobe(r) : r()));
    if (my !== tok) throw 0;
    go('detect');
    caption(2);
    await w(1500);
    bus.scan?.(); // waits for the zoom from space to land, then scans
    await w(8300);
    caption(3);
    bus.setNdvi?.(true);
    await w(3200);
    caption(4);
    go('twin');
    await w(5600);
    caption(5);
    go('control');
    await w(900);
    flyTo([PX - 44, 40, PZ - 24], [PX - 6, 0, 4], 1700);
    await w(1700);
    setValve(1, true);
    await w(500);
    setValve(2, true);
    await w(1200);
    flyTo([PX - 10, 26, lineZ(1) - 34], [-10, 0, lineZ(1)], 2200);
    await w(5500);
    caption(6);
    setSmart(true);
    flyTo([-56, 52, lineZ(4.5) + 80], [-6, 0, lineZ(4.5)], 1600);
    await w(5000);
    caption(7);
    acceptFlush();
    await w(4200);
    caption(8);
    triggerLeak();
    await w(2200);
    locateLeak();
    await w(5800);
    caption(9);
    useApp.setState({ toast: false });
    go('insights');
    await w(6000);
    // the AI reasons through the farm, then the hardware it drives
    caption(10);
    useApp.setState({ thinking: true });
    void import('./hardware/Lab3D'); // load the 3D hardware while the AI thinks
    await w(THINK_MS);
    useApp.setState({ thinking: false });
    go('hardware');
    document.querySelector('#s-hardware .ins')?.scrollTo({ top: 0 });
    caption(11);
    await w(900);
    bus.hw?.device('controller');
    await w(1600);
    bus.hw?.explode(true);
    await w(1800);
    bus.hw?.select('mcu');
    await w(1600);
    bus.hw?.select('relays');
    await w(1600);
    bus.hw?.device('palmValve');
    await w(1200);
    bus.hw?.explode(true);
    await w(1200);
    bus.hw?.select('coil');
    await w(1800);
    bus.hw?.device('pump');
    await w(900);
    bus.hw?.explode(true);
    await w(1200);
    bus.hw?.select('impeller');
    await w(1600);
    caption(12);
    await w(3500);
    stopDemo();
  } catch (e) {
    if (e !== 0) console.error(e);
  }
}
