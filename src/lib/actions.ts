/* UI actions that also move the 3D camera (shared by panels, the 3D scene and the demo). */
import { DATA } from '../data';
import { lineZ, PALMS, PX } from './layout';
import { flyTo } from './bus';
import { closeSide, go, selectPalm, selectValve, selectZone, useApp } from '../store';

export function selectPalmFly(i: number) {
  const p = PALMS[i];
  selectPalm(i, p.zone);
  flyTo([p.x - 10, 10, p.z + 14], [p.x, 2, p.z], 1300);
}

export function selectZoneFly(z: number) {
  selectZone(z);
  const zz = DATA.zones[z - 1];
  const zc = (lineZ(zz.lines[0]) + lineZ(zz.lines[zz.lines.length - 1])) / 2;
  flyTo([-56, 52, zc + 80], [-6, 0, zc], 1300);
}

export function locateLeak() {
  const wasControl = useApp.getState().screen === 'control';
  useApp.setState({ leak: true, leakFound: true, toast: false });
  if (!wasControl) go('control');
  closeSide();
  setTimeout(() => flyTo([24, 16, lineZ(2) - 18], [12, 0, lineZ(2)], 1600), wasControl ? 0 : 300);
}

/** Open the line valve's detail card and fly to it. */
export function selectValveFly(id: number) {
  selectValve(id);
  const z = lineZ(DATA.valves[id - 1].line);
  flyTo([PX - 30, 26, z + 38], [PX + 22, 0, z], 1300);
}
