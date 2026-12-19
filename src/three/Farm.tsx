/* 3D digital twin of the Liwa farm. Ported from the prototype's ensure3D():
   all geometry is built once, palms are instanced, and per-frame work (sway, water,
   basins, camera flights) mutates three.js objects in useFrame — React never re-renders per frame. */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { DATA, STC } from '../data';
import { BX, BZ, EX, GROUND, LG, lineZ, MPP18, PALMS, PX, PZ, rnd, toMetres } from '../lib/layout';
import { commitPalms, movePalm } from '../lib/imagery';
import { level, SZ } from '../lib/imagery';
import { clamp, easeInOutCubic, reducedMotion } from '../lib/util';
import { bus, type Vec3 } from '../lib/bus';
import { useApp, selectZone } from '../store';
import { stopDemo } from '../demo';
import { hideTip, showPalmTip, showPalmValveTip, showValveTip } from '../components/Tooltip';
import { selectPalmFly, selectValveFly, selectZoneFly } from '../lib/actions';

const PI = Math.PI;
// three r155+ uses physically based light units; ×π keeps the r128 brightness.
const L = PI;

function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.25, 'rgba(160,240,245,.9)');
  gr.addColorStop(1, 'rgba(43,196,208,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function labelTexture(txt: string, on: boolean) {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 96;
  const g = c.getContext('2d')!;
  g.fillStyle = on ? '#2BC4D0' : 'rgba(20,17,13,.92)';
  g.strokeStyle = on ? '#2BC4D0' : '#E3B04B';
  g.lineWidth = 5;
  g.beginPath();
  if (g.roundRect) g.roundRect(4, 4, 184, 88, 44);
  else g.rect(4, 4, 184, 88);
  g.fill();
  g.stroke();
  g.fillStyle = on ? '#14110D' : '#E9D8B4';
  g.font = '800 50px Manrope, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(txt, 96, 52);
  return new THREE.CanvasTexture(c);
}

function frondGeometry() {
  const Lf = 3.3, seg = 8, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const tt = i / seg, x = tt * Lf, y = 1.7 * tt - 2.1 * tt * tt, w = 0.5 * Math.pow(Math.sin(PI * Math.min(1, tt * 1.05)), 0.6) + 0.02;
    pos.push(x, y - 0.06, -w, x, y + 0.1, 0, x, y - 0.06, w);
  }
  for (let i = 0; i < seg; i++) {
    const a = i * 3;
    idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function buildScene(scene: THREE.Scene, rm: boolean) {
  const root = new THREE.Group();
  const add = <T extends THREE.Object3D>(o: T) => (root.add(o), o);
  const fogC = new THREE.Color('#0d0b09');
  scene.fog = new THREE.Fog(fogC, 180, 480);
  scene.background = fogC.clone();
  const hemi = add(new THREE.HemisphereLight(0x3a4a6a, 0x14110d, 0.75 * L));
  const key = add(new THREE.DirectionalLight(0x9fb4d8, 0.55 * L));
  key.position.set(-60, 80, 40);
  add(new THREE.AmbientLight(0xffffff, 0.08 * L));
  const uT = { value: 0 };
  const dotTex = dotTexture();

  // ground
  const groundM = new THREE.MeshStandardMaterial({ color: '#3a2e20', roughness: 1, flatShading: true });
  const gGeo = new THREE.PlaneGeometry(700, 700, 60, 60);
  {
    const p = gGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), d = Math.hypot(x, y);
      if (d > (GROUND ? 330 : 110)) p.setZ(i, Math.sin(x * 0.035) * Math.cos(y * 0.03) * Math.min(8, (d - 110) * 0.08) + Math.random() * 0.6);
    }
    gGeo.computeVertexNormals();
  }
  const ground = add(new THREE.Mesh(gGeo, groundM));
  ground.rotation.x = -PI / 2;
  if (GROUND) ground.position.y = -0.08; // keep the real imagery on top
  const soilM = new THREE.MeshStandardMaterial({ color: '#2a2117', roughness: 1, transparent: !!GROUND, opacity: GROUND ? 0.35 : 1 });
  const soil = add(new THREE.Mesh(new THREE.PlaneGeometry(BX * 2, BZ * 2), soilM));
  soil.rotation.x = -PI / 2;
  soil.position.y = 0.03;
  // the REAL farm under the twin: zoom-17 and zoom-18 satellite images, feathered into the desert
  const satM: THREE.MeshBasicMaterial[] = [];
  if (GROUND) {
    for (const z of [17, 18]) {
      const L = level(z);
      if (!L?.ready || !L.soft) continue;
      const tex = new THREE.CanvasTexture(L.soft);
      tex.anisotropy = 4;
      const size = SZ * MPP18 * 2 ** (18 - z) * GROUND.metresToUnits;
      // unlit, so the photo keeps its real colours by day and is tinted moonlit at night
      const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
      const plane = add(new THREE.Mesh(new THREE.PlaneGeometry(size, size), m));
      plane.rotation.x = -PI / 2;
      plane.position.set(GROUND.imageCentre[0], 0.01 + (z - 17) * 0.01, GROUND.imageCentre[1]);
      plane.renderOrder = -1;
      satM.push(m);
    }
  }
  // dunes
  const duneM = new THREE.MeshStandardMaterial({ color: '#4a3a28', roughness: 1, flatShading: true });
  // dunes, pushed out beyond the real imagery when it is shown
  const far = GROUND ? 1.9 : 1;
  ([[-150, -90, 40, 10, 26], [160, -100, 46, 12, 22], [-160, 90, 36, 9, 30], [170, 80, 50, 13, 26], [0, -150, 60, 11, 24], [20, 150, 56, 9, 22]] as const).map(([x, z, sx, sy, sz]) => [x * far, z * far, sx, sy, sz] as const).forEach(([x, z, sx, sy, sz]) => {
    const m = add(new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), duneM));
    m.scale.set(sx, sy, sz);
    m.position.set(x, -sy * 0.35, z);
  });
  // boundary
  add(new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints([[-BX, -BZ], [BX, -BZ], [BX, BZ], [-BX, BZ]].map(([x, z]) => new THREE.Vector3(x, 0.12, z))),
    new THREE.LineBasicMaterial({ color: '#E3B04B', transparent: true, opacity: 0.55 }),
  ));
  // zone tints
  const zoneMesh = DATA.zones.map(z => {
    const ls = z.lines, z0 = lineZ(ls[0]) - LG / 2, z1 = lineZ(ls[ls.length - 1]) + LG / 2;
    const m = add(new THREE.Mesh(new THREE.PlaneGeometry(BX * 2 - 4, z1 - z0 - 0.6), new THREE.MeshBasicMaterial({ color: STC[z.status], transparent: true, opacity: 0.11, depthWrite: false })));
    m.rotation.x = -PI / 2;
    m.position.set(0, 0.06, (z0 + z1) / 2);
    m.userData.zone = z.id;
    return m;
  });
  // pump house, tank, well
  const wallM = new THREE.MeshStandardMaterial({ color: '#d8c8a8', roughness: 0.9, flatShading: true });
  add(new THREE.Mesh(new THREE.BoxGeometry(6, 3.6, 5), wallM)).position.set(PX - 9, 1.8, PZ);
  add(new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.4, 5.6), new THREE.MeshStandardMaterial({ color: '#6B3A1E' }))).position.set(PX - 9, 3.8, PZ);
  const door = add(new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.2), new THREE.MeshBasicMaterial({ color: '#E3B04B' })));
  door.position.set(PX - 5.98, 1.1, PZ);
  door.rotation.y = PI / 2;
  add(new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 4, 16), new THREE.MeshStandardMaterial({ color: '#bfb39a', flatShading: true }))).position.set(PX - 9, 2, PZ - 6.5);
  add(new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 1.1, 12, 1, true), new THREE.MeshStandardMaterial({ color: '#8c7656', side: THREE.DoubleSide }))).position.set(PX - 14, 0.55, PZ + 4);
  const wellW = add(new THREE.Mesh(new THREE.CircleGeometry(1.3, 16), new THREE.MeshBasicMaterial({ color: '#2BC4D0' })));
  wellW.rotation.x = -PI / 2;
  wellW.position.set(PX - 14, 0.8, PZ + 4);
  // pipes
  const pipeBase = () => new THREE.MeshStandardMaterial({ color: '#5e554a', roughness: 0.6, emissive: '#000000' });
  const mainM = pipeBase();
  const main = add(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1, 8), mainM));
  const mz0 = PZ, mz1 = lineZ(6);
  main.scale.y = mz1 - mz0;
  main.rotation.x = PI / 2;
  main.position.set(PX, 0.32, (mz0 + mz1) / 2);
  const feed = add(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 6, 8), mainM));
  feed.rotation.z = PI / 2;
  feed.position.set(PX - 3, 0.32, PZ);

  const lineMesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = [];
  const valveMesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = [];
  const valveHit: THREE.Mesh[] = [];
  const valveLbl: THREE.Sprite[] = [];
  const valveLamp: THREE.Sprite[] = [];
  const lblCache: Record<string, THREE.Texture> = {};
  const getLbl = (id: number, on: boolean) => lblCache[id + '_' + on] || (lblCache[id + '_' + on] = labelTexture('V' + id, on));
  for (let l = 1; l <= 6; l++) {
    const len = EX - (PX + 2);
    const m = add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, len, 6), pipeBase()));
    m.rotation.z = PI / 2;
    m.position.set(PX + 2 + len / 2, 0.22, lineZ(l));
    lineMesh.push(m);
    const vx = PX + 2.2, vz = lineZ(l);
    add(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.25, 2.6), new THREE.MeshStandardMaterial({ color: '#4a3f33' }))).position.set(vx, 0.12, vz);
    const v = add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.3, 1.5), new THREE.MeshStandardMaterial({ color: '#7A6A52', emissive: '#000' })));
    v.position.set(vx, 0.9, vz);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.8, 6), new THREE.MeshStandardMaterial({ color: '#E3B04B' }))).position.set(vx, 1.9, vz);
    const wh = add(new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.14, 6, 16), new THREE.MeshStandardMaterial({ color: '#E3B04B', emissive: '#3a2a08' })));
    wh.rotation.x = PI / 2;
    wh.position.set(vx, 2.3, vz);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5.6, 5), new THREE.MeshStandardMaterial({ color: '#6B6256' }))).position.set(vx, 4.8, vz);
    const lamp = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: '#2BC4D0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    lamp.position.set(vx, 2.3, vz);
    lamp.scale.set(5, 5, 5);
    lamp.visible = false;
    valveLamp.push(lamp);
    const lb = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: getLbl(l, false), transparent: true, depthTest: false })));
    lb.position.set(vx, 7.6, vz);
    lb.scale.set(6.4, 3.2, 1);
    lb.renderOrder = 5;
    lb.userData.on = false;
    valveLbl.push(lb);
    const vh = add(new THREE.Mesh(new THREE.BoxGeometry(3.2, 7.5, 3.2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })));
    vh.position.set(vx, 3.7, vz);
    vh.userData.valve = l;
    valveHit.push(vh);
    valveMesh.push(v);
  }

  // palms (instanced)
  const N = PALMS.length, FR = 9;
  const trunkGeo = new THREE.CylinderGeometry(0.2, 0.32, 1, 6, 3);
  trunkGeo.translate(0, 0.5, 0);
  const trunk = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: '#6b4a2e', roughness: 1, flatShading: true }), N);
  const frondM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, flatShading: true, side: THREE.DoubleSide });
  const sway = rm ? 0 : 1;
  frondM.onBeforeCompile = sh => {
    sh.uniforms.uTime = uT;
    sh.vertexShader =
      'uniform float uTime;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
    float ph=0.0;
    #ifdef USE_INSTANCING
    ph=instanceMatrix[3][0]*0.37+instanceMatrix[3][2]*0.23;
    #endif
    float kk=position.x/3.3;transformed.y+=sin(uTime*1.7+ph)*0.16*${sway.toFixed(1)}*kk*kk;transformed.z+=cos(uTime*1.25+ph)*0.13*${sway.toFixed(1)}*kk*kk;`,
      );
  };
  const fronds = new THREE.InstancedMesh(frondGeometry(), frondM, N * FR);
  const basin = new THREE.InstancedMesh(new THREE.CircleGeometry(1.05, 14), new THREE.MeshBasicMaterial({ color: '#ffffff' }), N);
  const rim = new THREE.InstancedMesh(new THREE.TorusGeometry(1.1, 0.09, 4, 14), new THREE.MeshStandardMaterial({ color: '#4a3826', flatShading: true }), N);
  const hit = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.3, 1.3, 6, 6).translate(0, 3, 0), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), N);
  // one small valve per palm, on the line pipe, and a drip tube from it to the palm basin
  const pvalve = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.34, 0.34, 0.55, 8), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, flatShading: true }), N);
  const pcap = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.2, 0.18, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), N);
  const tube = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 4).rotateX(PI / 2).translate(0, 0, 0.5), new THREE.MeshBasicMaterial({ color: '#ffffff' }), N);
  const pvHit = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 1.6, 1.4), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), N);
  [trunk, fronds, basin, rim, hit, pvalve, pcap, tube, pvHit].forEach(m => {
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    add(m);
  });
  /** where each palm's valve sits: on its line, straight across from the palm */
  const valveAt = (p: (typeof PALMS)[number]) => {
    const lz = lineZ(p.line), side = Math.sign(p.z - lz) || 1;
    return [p.x, lz + side * 0.55, side] as const;
  };
  {
    const d = new THREE.Object3D();
    for (const p of PALMS) {
      const [vx, vz, side] = valveAt(p);
      d.rotation.set(0, 0, 0);
      d.scale.set(1, 1, 1);
      d.position.set(vx, 0.45, vz);
      d.updateMatrix();
      pvalve.setMatrixAt(p.i, d.matrix);
      d.position.set(vx, 0.82, vz);
      d.updateMatrix();
      pcap.setMatrixAt(p.i, d.matrix);
      d.position.set(vx, 0.7, vz);
      d.updateMatrix();
      pvHit.setMatrixAt(p.i, d.matrix);
      const len = Math.max(0.001, Math.abs(p.z - vz) - 1.05);
      d.position.set(vx, 0.12, vz);
      d.rotation.set(0, side > 0 ? 0 : PI, 0);
      d.scale.set(1, 1, len);
      d.updateMatrix();
      tube.setMatrixAt(p.i, d.matrix);
    }
    const c = new THREE.Color('#7A6A52');
    PALMS.forEach(p => {
      pvalve.setColorAt(p.i, c);
      pcap.setColorAt(p.i, c);
      tube.setColorAt(p.i, c);
    });
  }
  const fcol = new THREE.Color();
  const FC = { healthy: ['#4f8a3a', '#5f9a42'], stressed: ['#8a8a3a', '#9a8a40'], salt: ['#8f7d4a', '#a08a50'] };
  const frondInfo: { a: number; tl: number; s: number }[] = [];
  PALMS.forEach(p => {
    const st = DATA.zones[p.zone - 1].status;
    for (let j = 0; j < FR; j++) {
      const k = p.i * FR + j;
      fcol.set(FC[st][j % 2]);
      fcol.offsetHSL(0, 0, (rnd() - 0.5) * 0.06);
      fronds.setColorAt(k, fcol);
      frondInfo.push({ a: (j / FR) * PI * 2 + rnd() * 0.5, tl: j % 3 === 0 ? 0.35 + rnd() * 0.25 : -0.05 - rnd() * 0.25, s: 0.85 + rnd() * 0.3 });
    }
  });
  const dry = new THREE.Color('#3a2a1c'), wet = new THREE.Color('#2BC4D0'), hl = new THREE.Color('#E3B04B');
  PALMS.forEach(p => basin.setColorAt(p.i, dry));
  const dmy = new THREE.Object3D();
  const grow = new Float32Array(N).fill(0);
  function setMatrices() {
    for (const p of PALMS) {
      const g = grow[p.i], sg = Math.max(0.001, g);
      dmy.position.set(p.x, 0, p.z);
      dmy.rotation.set(0, 0, Math.sin(p.i) * 0.04);
      dmy.scale.set(1, p.h * sg, 1);
      dmy.updateMatrix();
      trunk.setMatrixAt(p.i, dmy.matrix);
      dmy.rotation.set(0, 0, 0);
      dmy.scale.set(sg, sg, sg);
      dmy.position.set(p.x, 0.05, p.z);
      dmy.updateMatrix();
      hit.setMatrixAt(p.i, dmy.matrix);
      dmy.rotation.set(-PI / 2, 0, 0);
      dmy.position.set(p.x, 0.08, p.z);
      const bs = Math.min(1, g * 1.5) || 0.001;
      dmy.scale.set(bs, bs, 1);
      dmy.updateMatrix();
      basin.setMatrixAt(p.i, dmy.matrix);
      dmy.rotation.set(PI / 2, 0, 0);
      dmy.position.set(p.x, 0.06, p.z);
      dmy.updateMatrix();
      rim.setMatrixAt(p.i, dmy.matrix);
      const top = p.h * sg + Math.sin(p.i) * 0.04;
      for (let j = 0; j < FR; j++) {
        const f = frondInfo[p.i * FR + j];
        dmy.position.set(p.x + Math.sin(p.i) * 0.04 * top, top, p.z);
        dmy.rotation.set(0, f.a, f.tl);
        const s = f.s * sg * 0.66;
        dmy.scale.set(s, s, s);
        dmy.updateMatrix();
        fronds.setMatrixAt(p.i * FR + j, dmy.matrix);
      }
    }
    [trunk, fronds, basin, rim, hit].forEach(m => (m.instanceMatrix.needsUpdate = true));
    hit.boundingSphere = null; // recomputed on next raycast
    hit.boundingBox = null;
  }
  setMatrices();

  // stars
  const sp: number[] = [];
  for (let i = 0; i < 900; i++) {
    const th = Math.random() * PI * 2, ph = Math.random() * PI * 0.45, r = 420;
    sp.push(Math.cos(th) * Math.sin(ph) * r, Math.cos(ph) * r * 0.8 + 20, Math.sin(th) * Math.sin(ph) * r);
  }
  const stars = add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)), new THREE.PointsMaterial({ color: '#E9D8B4', size: 1.4, sizeAttenuation: false, transparent: true, opacity: 0.8, fog: false })));

  // water particles
  const PER = 90, wp = new Float32Array(6 * PER * 3);
  const wGeo = new THREE.BufferGeometry();
  wGeo.setAttribute('position', new THREE.BufferAttribute(wp, 3));
  const wMat = new THREE.PointsMaterial({ color: '#2BC4D0', size: 2.1, map: dotTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const water = add(new THREE.Points(wGeo, wMat));
  water.frustumCulled = false;

  // leak marker + selection ring
  const leakS = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: '#E2583E', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  leakS.position.set(12, 0.6, lineZ(2));
  leakS.scale.set(5, 5, 5);
  leakS.visible = false;
  const selRing = add(new THREE.Mesh(new THREE.RingGeometry(1.4, 1.7, 24), new THREE.MeshBasicMaterial({ color: '#E3B04B', transparent: true, opacity: 0.95, side: THREE.DoubleSide })));
  selRing.rotation.x = -PI / 2;
  selRing.visible = false;

  const pf = new Float32Array(N).fill(1);
  const cClosed = new THREE.Color('#E2583E'), cIdle = new THREE.Color('#8a7a5c'), cCap = new THREE.Color('#E3B04B'), cTube = new THREE.Color('#3d362d');
  return { root, uT, hemi, key, groundM, soilM, duneM, satM, pvalve, pcap, tube, pvHit, pf, cClosed, cIdle, cCap, cTube, stars, wMat, wGeo, wp, PER, zoneMesh, lineMesh, valveMesh, valveHit, valveLbl, valveLamp, getLbl, mainM, basin, hit, grow, setMatrices, dry, wet, hl, leakS, selRing };
}

/* water path from the pump along the main pipe into line l */
const seg = (l: number) => {
  const zl = lineZ(l);
  return [[PX - 6, PZ], [PX, PZ], [PX, zl], [EX, zl]];
};
const segLen = (l: number) => {
  const s = seg(l);
  let len = 0;
  for (let i = 1; i < s.length; i++) len += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
  return len;
};
// path lengths depend on the farm layout, so they are recomputed when it changes
let LEN = [0, 0, 0, 0, 0, 0, 0];
const computeLEN = () => (LEN = [0, 1, 2, 3, 4, 5, 6].map(l => (l ? segLen(l) : 0)));
const at = (l: number, d: number): [number, number] => {
  const s = seg(l);
  for (let i = 1; i < s.length; i++) {
    const len = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
    if (d <= len) {
      const k = d / len;
      return [s[i - 1][0] + (s[i][0] - s[i - 1][0]) * k, s[i - 1][1] + (s[i][1] - s[i - 1][1]) * k];
    }
    d -= len;
  }
  return s[s.length - 1] as [number, number];
};
/** distance along the pipes from the pump to the point on the line opposite palm p */
const palmD = (p: (typeof PALMS)[number]) => 6 + Math.abs(lineZ(p.line) - PZ) + (p.x - PX);

const C2 = (a: string, b: string) => [new THREE.Color(a), new THREE.Color(b)] as const;
const SAT_NIGHT = new THREE.Color('#4e4a5e');
const PAL = { bg: C2('#e7b27a', '#0d0b09'), gr: C2('#d4ab74', '#3a2e20'), so: C2('#b0875a', '#2a2117'), du: C2('#dcb27a', '#4a3a28'), hs: C2('#ffe2b0', '#3a4a6a'), hg: C2('#8a5a30', '#14110d'), k: C2('#ffb066', '#9fb4d8') };

export function Farm() {
  const { scene, camera, gl, controls } = useThree();
  const rm = useMemo(reducedMotion, []);
  const layoutRev = useApp(s => s.layoutRev);
  // rebuilt when the real farm (detected palms + satellite ground) is applied
  const F = useMemo(() => {
    computeLEN();
    const f = buildScene(scene, rm);
    // after a palm edit the farm is swapped in place: palms appear grown, no grow-in
    const app = useApp.getState();
    if (app.layoutFromEdit && app.built) {
      f.grow.fill(1);
      f.setMatrices();
    }
    return f;
  }, [scene, rm, layoutRev]); // eslint-disable-line react-hooks/exhaustive-deps
  const st = useRef({ pv: null as null | boolean[], pfMoving: false, lastB: 0, fly: null as null | { t: number; dur: number; p0: THREE.Vector3; t0: THREE.Vector3; p1: THREE.Vector3; t1: THREE.Vector3 }, dn: 1, buildT: 0, acc: 0, hov: -1, fill: [0, 0, 0, 0, 0, 0, 0], last: 0 });
  const tmpC = useMemo(() => new THREE.Color(), []);
  const ctl = controls as unknown as OrbitControlsImpl | null;

  /* day / night palette */
  const applyDN = (k: number) => {
    const m = (p: readonly [THREE.Color, THREE.Color]) => tmpC.copy(p[0]).lerp(p[1], k);
    (scene.background as THREE.Color).copy(m(PAL.bg));
    (scene.fog as THREE.Fog).color.copy(scene.background as THREE.Color);
    F.groundM.color.copy(m(PAL.gr));
    F.soilM.color.copy(m(PAL.so));
    F.duneM.color.copy(m(PAL.du));
    // satellite ground: full colour by day, a deep blue-brown at night
    F.satM.forEach(mt => mt.color.copy(tmpC.set('#ffffff').lerp(SAT_NIGHT, k)));
    F.hemi.color.copy(m(PAL.hs));
    F.hemi.groundColor.copy(m(PAL.hg));
    F.key.color.copy(m(PAL.k));
    F.hemi.intensity = (0.75 + (1 - k) * 0.25) * L;
    F.key.intensity = (0.55 + (1 - k) * 0.9) * L;
    F.key.position.set(-60 + (1 - k) * -40, 80 - (1 - k) * 45, 40 + (1 - k) * 30);
    F.stars.material.opacity = 0.8 * k;
    F.wMat.opacity = 0.55 + 0.45 * k;
    F.wMat.size = 1.7 + 0.5 * k;
  };

  // mount / unmount
  useEffect(() => {
    scene.add(F.root);
    applyDN(useApp.getState().night ? 1 : 0);
    st.current.dn = useApp.getState().night ? 1 : 0;
    const flyTo = (pos: Vec3, tgt: Vec3, dur = 1400) => {
      const c = controls as unknown as OrbitControlsImpl | null;
      if (!c) return;
      if (rm) {
        camera.position.set(...pos);
        c.target.set(...tgt);
        st.current.fly = null;
        return;
      }
      st.current.fly = { t: performance.now(), dur, p0: camera.position.clone(), t0: c.target.clone(), p1: new THREE.Vector3(...pos), t1: new THREE.Vector3(...tgt) };
    };
    bus.flyTo = flyTo;
    return () => {
      scene.remove(F.root);
      F.root.traverse(o => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []).forEach(mt => mt.dispose());
      });
      bus.flyTo = null;
    };
  }, [F, scene, camera, controls]); // eslint-disable-line react-hooks/exhaustive-deps

  // build (grow-in + opening camera flight), then any flight requested before mount
  const buildId = useApp(s => s.buildId);
  useEffect(() => {
    if (!ctl || !buildId) return;
    F.grow.fill(0);
    F.setMatrices();
    st.current.buildT = performance.now();
    camera.position.set(-40, 230, 240);
    ctl.target.set(0, 0, 0);
    // overview: the prototype framing for a 70-unit-deep farm, pulled back for deeper real farms
    const d = Math.max(1, BZ / 35) ** 0.8;
    bus.flyTo?.([-112 * d, 72 * d, 108 * d], [-12, 0, 0], 3200);
    if (bus.pendingFly) {
      const p = bus.pendingFly;
      bus.pendingFly = null;
      bus.flyTo?.(p.pos, p.tgt, p.dur);
    }
  }, [buildId, ctl]); // eslint-disable-line react-hooks/exhaustive-deps

  // selection ring follows the selected palm
  const selPalm = useApp(s => s.selPalm);
  useEffect(() => {
    if (selPalm == null) {
      F.selRing.visible = false;
      return;
    }
    const p = PALMS[selPalm];
    F.selRing.visible = true;
    F.selRing.position.set(p.x, 0.12, p.z);
  }, [selPalm, F]);

  // hover / click (raycast against valves, palms, zones)
  useEffect(() => {
    const el = gl.domElement;
    const ray = new THREE.Raycaster(), mv = new THREE.Vector2();
    let down: [number, number] | null = null;
    /* Move palms mode: pick a palm up and slide it over the ground */
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitPt = new THREE.Vector3();
    let carry: null | { i: number; moved: boolean; x0: number; y0: number } = null;
    const orbit = () => controls as unknown as OrbitControlsImpl | null;
    const toGround = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      mv.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(mv, camera);
      return ray.ray.intersectPlane(groundPlane, hitPt);
    };
    // capture phase: runs before OrbitControls, so the camera stays still while a palm is carried
    const grab = (e: PointerEvent) => {
      const app = useApp.getState();
      if (!app.moveMode || !app.built || st.current.fly) return;
      const p = pick(e);
      const i = p && 'palm' in p ? p.palm! : p && 'palmValve' in p ? p.palmValve! : -1;
      if (i < 0) return;
      const c = orbit();
      if (c) c.enabled = false;
      carry = { i, moved: false, x0: e.clientX, y0: e.clientY };
      el.setPointerCapture(e.pointerId);
      el.style.cursor = 'grabbing';
      hideTip();
      F.selRing.visible = true;
      F.selRing.position.set(PALMS[i].x, 0.12, PALMS[i].z);
      e.stopPropagation();
    };
    const carryMove = (e: PointerEvent) => {
      if (!carry) return false;
      if (!carry.moved && Math.hypot(e.clientX - carry.x0, e.clientY - carry.y0) < 3) return true;
      const g = toGround(e);
      if (!g) return true;
      carry.moved = true;
      const p = PALMS[carry.i];
      p.x = Math.max(-BX - 60, Math.min(BX + 60, g.x));
      p.z = Math.max(-BZ - 60, Math.min(BZ + 60, g.z));
      F.setMatrices();
      F.selRing.position.set(p.x, 0.12, p.z);
      return true;
    };
    const drop = () => {
      if (!carry) return false;
      const c = orbit();
      if (c) c.enabled = true;
      const { i, moved } = carry;
      carry = null;
      el.style.cursor = 'grab';
      F.selRing.visible = false;
      if (moved) {
        const p = PALMS[i];
        // save the move on the satellite layout: boundary, lines, valves and the plan follow
        if (toMetres && p.src >= 0) {
          movePalm(p.src, ...toMetres(p.x, p.z));
          commitPalms();
        }
      }
      return true;
    };
    const pick = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      mv.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(mv, camera);
      const vv = ray.intersectObjects(F.valveHit);
      if (vv.length) return { valve: vv[0].object.userData.valve as number };
      const pv = ray.intersectObject(F.pvHit);
      if (pv.length && pv[0].instanceId != null) return { palmValve: pv[0].instanceId };
      const h = ray.intersectObject(F.hit);
      if (h.length && h[0].instanceId != null) return { palm: h[0].instanceId };
      const z = ray.intersectObjects(F.zoneMesh);
      if (z.length) return { zone: z[0].object.userData.zone as number };
      return null;
    };
    const move = (e: PointerEvent) => {
      if (carryMove(e)) return;
      if (!useApp.getState().built || st.current.fly) return;
      const p = pick(e);
      const id = p && 'palm' in p ? p.palm! : p && 'palmValve' in p ? p.palmValve! : -1;
      st.current.hov = id;
      if (p && 'palmValve' in p) showPalmValveTip(p.palmValve!, e.clientX, e.clientY);
      else if (id >= 0) showPalmTip(id, e.clientX, e.clientY);
      else if (p && 'valve' in p) showValveTip(p.valve!, e.clientX, e.clientY);
      else hideTip();
      const canCarry = useApp.getState().moveMode && p && ('palm' in p || 'palmValve' in p);
      el.style.cursor = canCarry ? 'grab' : p ? 'pointer' : 'grab';
      if (useApp.getState().moveMode && !canCarry) hideTip();
    };
    const leave = () => {
      st.current.hov = -1;
      hideTip();
    };
    const pdown = (e: PointerEvent) => {
      down = [e.clientX, e.clientY];
    };
    const up = (e: PointerEvent) => {
      if (drop()) {
        down = null;
        return;
      }
      if (useApp.getState().moveMode) return; // in move mode a click does not open cards
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
      down = null;
      const p = pick(e);
      if (!p) return;
      stopDemo();
      hideTip();
      // valves open their detail card (water figures + the switch) instead of toggling straight away
      if ('valve' in p) selectValveFly(p.valve!);
      else if ('palmValve' in p) selectPalmFly(p.palmValve!);
      else if ('palm' in p) selectPalmFly(p.palm!);
      else {
        selectZone(p.zone!);
        selectZoneFly(p.zone!);
      }
    };
    el.addEventListener('pointerdown', grab, { capture: true });
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    el.addEventListener('pointerdown', pdown);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', drop);
    return () => {
      el.removeEventListener('pointerdown', grab, { capture: true });
      el.removeEventListener('pointercancel', drop);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      el.removeEventListener('pointerdown', pdown);
      el.removeEventListener('pointerup', up);
    };
  }, [gl, camera, F, controls]);

  useFrame(() => {
    const now = performance.now();
    const S = st.current;
    const dt = Math.min(0.05, S.last ? (now - S.last) / 1000 : 0);
    S.last = now;
    const app = useApp.getState();
    F.uT.value = now / 1000;

    // grow-in
    if (S.buildT) {
      const k = (now - S.buildT) / (rm ? 300 : 2600);
      let doneG = true;
      for (const p of PALMS) {
        const d = clamp(k * 1.6 - ((p.x - PX) / (EX - PX)) * 0.5 - (p.row / 12) * 0.3, 0, 1);
        const v = d < 1 ? 1 + 2.70158 * Math.pow(d - 1, 3) + 1.70158 * Math.pow(d - 1, 2) : 1;
        F.grow[p.i] = d <= 0 ? 0 : v;
        if (d < 1) doneG = false;
      }
      F.setMatrices();
      if (doneG) S.buildT = 0;
    }

    // day / night cross-fade
    const dnT = app.night ? 1 : 0;
    if (S.dn !== dnT) {
      S.dn += Math.sign(dnT - S.dn) * Math.min(Math.abs(dnT - S.dn), rm ? 1 : dt / 1.1);
      applyDN(S.dn);
    }

    // line fill: opens over ~5 s, drains over ~2.4 s
    let anyB = false;
    for (let l = 1; l <= 6; l++) {
      const open = !!app.valves[l];
      const f0 = S.fill[l];
      S.fill[l] += open ? Math.min(dt / 5, 1 - S.fill[l]) : -Math.min(dt / 2.4, S.fill[l]);
      if (f0 !== S.fill[l]) anyB = true;
      const m = F.lineMesh[l - 1].material;
      const leakOn = app.leak && l === 2;
      if (leakOn) {
        const pu = rm ? 1 : 0.5 + 0.5 * Math.sin(now / 220);
        m.emissive.set('#E2583E');
        m.emissiveIntensity = app.leakFound ? 0.6 + pu * 0.9 : 0.35 + pu * 0.4;
      } else {
        m.emissive.set('#2BC4D0');
        m.emissiveIntensity = S.fill[l] * 0.55;
      }
      const vm = F.valveMesh[l - 1].material;
      vm.emissive.set(open ? '#2BC4D0' : '#000');
      vm.emissiveIntensity = open ? 0.8 : 0;
      vm.color.set(open ? '#2BC4D0' : '#7A6A52');
      F.valveLamp[l - 1].visible = open;
      if (open) {
        const s = rm ? 5 : 4.5 + 1.2 * Math.sin(now / 260 + l);
        F.valveLamp[l - 1].scale.set(s, s, s);
      }
      const lb = F.valveLbl[l - 1];
      if (lb.userData.on !== open) {
        lb.userData.on = open;
        lb.material.map = F.getLbl(l, open);
        lb.material.needsUpdate = true;
      }
    }
    F.mainM.emissive.set('#2BC4D0');
    F.mainM.emissiveIntensity = Math.max(...S.fill.slice(1)) * 0.5;

    // particles (static glow under reduced motion)
    const flowT = rm ? 0 : now * 0.012;
    let k = 0;
    for (let l = 1; l <= 6; l++) {
      const Ln = LEN[l], front = S.fill[l] * Ln;
      for (let j = 0; j < F.PER; j++) {
        const d = ((j / F.PER) * Ln + flowT) % Ln;
        if (S.fill[l] > 0.001 && d <= front) {
          const [x, z] = at(l, d);
          F.wp[k++] = x;
          F.wp[k++] = 0.5 + (rm ? 0 : Math.sin(j * 1.3 + now * 0.006) * 0.08);
          F.wp[k++] = z;
        } else {
          F.wp[k++] = 0;
          F.wp[k++] = -50;
          F.wp[k++] = 0;
        }
      }
    }
    F.wGeo.attributes.position.needsUpdate = true;

    // basins fill as the water front passes each palm — only if that palm's own valve is open
    const pvChanged = S.pv !== app.palmValves;
    const settling = S.pfMoving;
    if (anyB || pvChanged || settling || S.acc <= 0 || S.hov >= 0 || app.selPalm != null) {
      const dtB = Math.min(0.25, (now - (S.lastB || now)) / 1000);
      S.lastB = now;
      S.acc = 0.1;
      S.pv = app.palmValves;
      S.pfMoving = false;
      for (const p of PALMS) {
        const open = app.palmValves[p.i] !== false;
        const front = S.fill[p.line] * LEN[p.line];
        const reach = clamp((front - palmD(p)) / 14, 0, 1);
        // a palm valve opens over ~1 s and drains its basin over ~0.8 s
        const tgt = open ? 1 : 0, pf = F.pf[p.i];
        const step = rm ? 1 : dtB / (open ? 1 : 0.8);
        F.pf[p.i] = pf < tgt ? Math.min(tgt, pf + step) : Math.max(tgt, pf - step);
        if (F.pf[p.i] !== tgt) S.pfMoving = true;
        const w = reach * F.pf[p.i];
        tmpC.copy(F.dry).lerp(F.wet, w * (app.night ? 1 : 0.85));
        if (w > 0 && !rm) tmpC.multiplyScalar(0.75 + 0.25 * Math.sin(now / 400 + p.x * 0.3));
        if (p.i === S.hov) tmpC.lerp(F.hl, 0.6);
        F.basin.setColorAt(p.i, tmpC);
        // the palm's valve: coral = closed by hand, glowing water = feeding the palm, gold = open, waiting for water
        const vc = !open ? F.cClosed : reach > 0 ? F.wet : F.cIdle;
        F.pvalve.setColorAt(p.i, vc);
        F.pcap.setColorAt(p.i, !open ? F.cClosed : reach > 0 ? F.wet : F.cCap);
        F.tube.setColorAt(p.i, w > 0.05 ? F.wet : F.cTube);
      }
      F.basin.instanceColor!.needsUpdate = true;
      F.pvalve.instanceColor!.needsUpdate = true;
      F.pcap.instanceColor!.needsUpdate = true;
      F.tube.instanceColor!.needsUpdate = true;
    } else S.acc -= dt;

    // zone tints (Zone 3 pulses while Smart mode recommends a flush)
    F.zoneMesh.forEach(m => {
      const sel = m.userData.zone === app.selZone;
      const tg = sel ? 0.28 : app.smart && m.userData.zone === 3 && !app.flush ? 0.2 + (rm ? 0 : 0.08 * Math.sin(now / 300)) : 0.11;
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.opacity += (tg - mat.opacity) * 0.1;
    });

    // leak sprite
    F.leakS.visible = app.leak;
    if (app.leak) {
      const s = 4 + 2.5 * (rm ? 1 : 0.5 + 0.5 * Math.sin(now / 220)) * (app.leakFound ? 1.6 : 1);
      F.leakS.scale.set(s, s, s);
    }
    if (F.selRing.visible && !rm) {
      F.selRing.rotation.z += dt;
      const s = 1 + 0.08 * Math.sin(now / 200);
      F.selRing.scale.set(s, s, s);
    }

    // camera flight
    if (S.fly && ctl) {
      const q = clamp((now - S.fly.t) / S.fly.dur, 0, 1), e = easeInOutCubic(q);
      camera.position.lerpVectors(S.fly.p0, S.fly.p1, e);
      ctl.target.lerpVectors(S.fly.t0, S.fly.t1, e);
      if (q >= 1) S.fly = null;
    }
  });

  return null;
}
