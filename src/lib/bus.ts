/**
 * Imperative handles between React UI, canvases and the 3D scene
 * (camera flights, scan, globe zoom). Kept outside React so the demo script
 * and 60fps loops can call them without re-rendering.
 */
export type Vec3 = [number, number, number];

interface Fly {
  pos: Vec3;
  tgt: Vec3;
  dur?: number;
}

export const bus = {
  /* 3D twin (set by the scene once mounted) */
  flyTo: null as null | ((pos: Vec3, tgt: Vec3, dur?: number) => void),
  /** a flight requested before the scene was ready: played as soon as it mounts */
  pendingFly: null as null | Fly,
  /* globe */
  zoomGlobe: null as null | ((cb: () => void) => void),
  resetGlobe: null as null | (() => void),
  /* detect map */
  scan: null as null | (() => void),
  resetMap: null as null | (() => void),
  setNdvi: null as null | ((on: boolean) => void),
  resetMapView: null as null | (() => void),
  /* 3D hardware lab (set while the Hardware page is open) */
  hw: null as null | { device: (id: string) => void; explode: (on: boolean) => void; select: (id: string | null) => void },
};

export function flyTo(pos: Vec3, tgt: Vec3, dur = 1400) {
  if (bus.flyTo) bus.flyTo(pos, tgt, dur);
  else bus.pendingFly = { pos, tgt, dur };
}
