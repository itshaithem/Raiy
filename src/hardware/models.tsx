/* Real-looking 3D models of the field kit, built from parts so they can be taken apart.
   Everything is procedural (no downloads): physically based materials + canvas textures. */
import * as THREE from 'three';
import { useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';

export type V3 = [number, number, number];
export interface PartGeo {
  id: string;
  /** assembled position */
  pos: V3;
  /** offset when taken apart */
  ex: V3;
  /** where the label sits, relative to the part */
  lab?: V3;
  rot?: V3;
  el: ReactNode;
}
export interface ModelDef {
  parts: PartGeo[];
  /** y of the floor (contact shadow) */
  floor: number;
  /** camera distance */
  cam: number;
  /** camera target y */
  ty?: number;
}

/* ---------- materials ---------- */
const phys = (p: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(p);
function tex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const solarTex = tex(512, 320, g => {
  g.fillStyle = '#d5d9de';
  g.fillRect(0, 0, 512, 320);
  const cols = 8, rows = 5, gap = 4;
  const cw = (512 - gap * (cols + 1)) / cols, ch = (320 - gap * (rows + 1)) / rows;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const x = gap + c * (cw + gap), y = gap + r * (ch + gap);
      const gr = g.createLinearGradient(x, y, x + cw, y + ch);
      gr.addColorStop(0, '#1a3060');
      gr.addColorStop(1, '#0a1530');
      g.fillStyle = gr;
      g.fillRect(x, y, cw, ch);
      g.fillStyle = 'rgba(190,200,215,.16)';
      for (let k = 3; k < ch; k += 4) g.fillRect(x, y + k, cw, 0.6);
      g.fillStyle = 'rgba(215,220,228,.8)';
      for (const b of [0.25, 0.5, 0.75]) g.fillRect(x + cw * b - 1, y, 2, ch);
    }
});

const meterTex = tex(512, 512, g => {
  g.fillStyle = '#f3efe6';
  g.beginPath();
  g.arc(256, 256, 256, 0, 7);
  g.fill();
  g.strokeStyle = '#2a2a2a';
  g.lineWidth = 3;
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2, r1 = i % 5 ? 228 : 214;
    g.beginPath();
    g.moveTo(256 + Math.cos(a) * r1, 256 + Math.sin(a) * r1);
    g.lineTo(256 + Math.cos(a) * 244, 256 + Math.sin(a) * 244);
    g.stroke();
  }
  g.fillStyle = '#111';
  g.fillRect(126, 150, 260, 74);
  g.font = 'bold 52px monospace';
  g.textBaseline = 'middle';
  const digits = '004862';
  for (let i = 0; i < 6; i++) {
    g.fillStyle = i > 3 ? '#c0392b' : '#111';
    g.fillRect(132 + i * 42, 156, 38, 62);
    g.fillStyle = '#fff';
    g.fillText(digits[i], 138 + i * 42, 189);
  }
  g.fillStyle = '#222';
  g.font = 'bold 34px sans-serif';
  g.fillText('m³', 236, 262);
  g.font = '22px sans-serif';
  g.fillText('×0.1 L', 300, 370);
  g.strokeStyle = '#222';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(256, 370, 44, 0, 7);
  g.stroke();
  g.strokeStyle = '#c0392b';
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(256, 370);
  g.lineTo(282, 340);
  g.stroke();
});

const gaugeTex = tex(256, 256, g => {
  g.fillStyle = '#f5f3ee';
  g.beginPath();
  g.arc(128, 128, 128, 0, 7);
  g.fill();
  g.strokeStyle = '#222';
  g.fillStyle = '#222';
  g.font = 'bold 20px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96);
    g.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112);
    g.stroke();
    if (i % 2 === 0) g.fillText(String(i), 128 + Math.cos(a) * 76, 128 + Math.sin(a) * 76);
  }
  g.font = 'bold 18px sans-serif';
  g.fillText('bar', 128, 178);
  const a = Math.PI * 0.75 + 0.42 * Math.PI * 1.5;
  g.strokeStyle = '#c0392b';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(128, 128);
  g.lineTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92);
  g.stroke();
});

const vfdTex = tex(256, 128, g => {
  g.fillStyle = '#0b1a14';
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#7dffb8';
  g.font = 'bold 54px monospace';
  g.fillText('42.5', 18, 64);
  g.font = 'bold 26px monospace';
  g.fillText('Hz', 180, 62);
  g.font = '22px monospace';
  g.fillStyle = '#5fd3ff';
  g.fillText('2.4 bar  RUN', 18, 108);
});

const batteryTex = tex(512, 192, g => {
  g.fillStyle = '#2d5ea8';
  g.fillRect(0, 0, 512, 192);
  g.fillStyle = '#ffffff';
  g.fillRect(0, 70, 512, 52);
  g.fillStyle = '#2d5ea8';
  g.font = 'bold 40px sans-serif';
  g.fillText('LiFePO₄  12.8 V  20 Ah', 30, 110);
  g.fillStyle = 'rgba(255,255,255,.8)';
  g.font = '20px sans-serif';
  g.fillText('DEEP CYCLE · SOLAR', 30, 160);
});

const relayTex = tex(128, 128, g => {
  g.fillStyle = '#2a5bbf';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#fff';
  g.font = 'bold 16px sans-serif';
  g.fillText('5VDC', 10, 30);
  g.font = '13px sans-serif';
  g.fillText('10A 250VAC', 10, 60);
  g.fillText('10A 30VDC', 10, 82);
});

export const M = {
  abs: phys({ color: '#dedbd3', roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
  absDark: phys({ color: '#3a3d42', roughness: 0.55, clearcoat: 0.15 }),
  absBlack: phys({ color: '#18191b', roughness: 0.5, clearcoat: 0.2 }),
  lid: phys({ color: '#e8f2f5', roughness: 0.05, transparent: true, opacity: 0.18, clearcoat: 1, depthWrite: false }),
  pvc: phys({ color: '#eeebe4', roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
  pvcGrey: phys({ color: '#4c5157', roughness: 0.45, clearcoat: 0.3 }),
  pvcPurple: phys({ color: '#6c4f86', roughness: 0.4, clearcoat: 0.3 }),
  brass: phys({ color: '#caa152', metalness: 1, roughness: 0.28 }),
  steel: phys({ color: '#c6cace', metalness: 1, roughness: 0.22 }),
  chrome: phys({ color: '#e6e8ea', metalness: 1, roughness: 0.08 }),
  alu: phys({ color: '#aeb2b8', metalness: 1, roughness: 0.38 }),
  pumpBlue: phys({ color: '#245b96', metalness: 0.35, roughness: 0.36, clearcoat: 0.7 }),
  rubber: phys({ color: '#151515', roughness: 0.88 }),
  pcb: phys({ color: '#1c6a3c', roughness: 0.42, clearcoat: 0.7 }),
  pcbBlack: phys({ color: '#17191c', roughness: 0.4, clearcoat: 0.6 }),
  gold: phys({ color: '#e0b45c', metalness: 1, roughness: 0.2 }),
  relay: phys({ map: relayTex, roughness: 0.35, clearcoat: 0.4 }),
  relayBlue: phys({ color: '#2a5bbf', roughness: 0.35, clearcoat: 0.4 }),
  terminal: phys({ color: '#2f8f4a', roughness: 0.5 }),
  solar: phys({ map: solarTex, metalness: 0.35, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04 }),
  copper: phys({ color: '#c07a45', metalness: 1, roughness: 0.3 }),
  red: phys({ color: '#c0392b', roughness: 0.45 }),
  blue: phys({ color: '#2d6fb5', roughness: 0.45 }),
  yellow: phys({ color: '#d9a62e', roughness: 0.45 }),
  green: phys({ color: '#3b8f4e', roughness: 0.5 }),
  battery: phys({ map: batteryTex, roughness: 0.35, clearcoat: 0.6 }),
  batteryBlue: phys({ color: '#2d5ea8', roughness: 0.35, clearcoat: 0.6 }),
  graphite: phys({ color: '#2b2b2b', metalness: 0.4, roughness: 0.55 }),
  meter: phys({ map: meterTex, roughness: 0.5 }),
  gauge: phys({ map: gaugeTex, roughness: 0.5 }),
  vfd: new THREE.MeshStandardMaterial({ map: vfdTex, emissiveMap: vfdTex, emissive: '#ffffff', emissiveIntensity: 0.9 }),
  glass: phys({ color: '#ffffff', roughness: 0.03, transparent: true, opacity: 0.2, clearcoat: 1, depthWrite: false }),
  sensorBand: phys({ color: '#b98a3c', metalness: 0.9, roughness: 0.3 }),
};
type Mat = THREE.Material;

/* ---------- small building blocks ---------- */
const H = Math.PI / 2;
function Cyl({ r = 0.1, rt, h = 1, m, p, rot, s = 32 }: { r?: number; rt?: number; h?: number; m: Mat; p?: V3; rot?: V3; s?: number }) {
  return (
    <mesh position={p} rotation={rot} material={m}>
      <cylinderGeometry args={[rt ?? r, r, h, s]} />
    </mesh>
  );
}
function Box({ a, m, p, rot }: { a: V3; m: Mat; p?: V3; rot?: V3 }) {
  return (
    <mesh position={p} rotation={rot} material={m}>
      <boxGeometry args={a} />
    </mesh>
  );
}
function RB({ a, r = 0.08, m, p, rot }: { a: V3; r?: number; m: Mat; p?: V3; rot?: V3 }) {
  return <RoundedBox args={a} radius={r} smoothness={4} position={p} rotation={rot} material={m} />;
}
function Torus({ r, t, m, p, rot }: { r: number; t: number; m: Mat; p?: V3; rot?: V3 }) {
  return (
    <mesh position={p} rotation={rot} material={m}>
      <torusGeometry args={[r, t, 12, 48]} />
    </mesh>
  );
}
/** thread rings along +y */
function Threads({ r, len, n, m, p, rot }: { r: number; len: number; n: number; m: Mat; p?: V3; rot?: V3 }) {
  return (
    <group position={p} rotation={rot}>
      <Cyl r={r * 0.97} h={len} m={m} />
      {Array.from({ length: n }, (_, i) => (
        <Torus key={i} r={r} t={r * 0.07} m={m} p={[0, -len / 2 + ((i + 0.5) * len) / n, 0]} rot={[H, 0, 0]} />
      ))}
    </group>
  );
}
function Wire({ pts, r = 0.03, m }: { pts: V3[]; r?: number; m: Mat }) {
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(v => new THREE.Vector3(...v))), 64, r, 10, false), []); // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh geometry={geo} material={m} />;
}
function Spring({ r, h, turns, t, m, p }: { r: number; h: number; turns: number; t: number; m: Mat; p?: V3 }) {
  const geo = useMemo(() => {
    class Helix extends THREE.Curve<THREE.Vector3> {
      constructor() {
        super();
      }
      getPoint(u: number, out = new THREE.Vector3()) {
        const a = u * turns * Math.PI * 2;
        return out.set(Math.cos(a) * r, -h / 2 + u * h, Math.sin(a) * r);
      }
    }
    return new THREE.TubeGeometry(new Helix(), turns * 40, t, 8, false);
  }, [r, h, turns, t]);
  return <mesh geometry={geo} material={m} position={p} />;
}
function Led({ p, c, blink = 0, s = 0.04 }: { p: V3; c: string; blink?: number; s?: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!blink || !ref.current) return;
    (ref.current.material as THREE.MeshStandardMaterial).emissiveIntensity = Math.sin(clock.elapsedTime * blink) > 0 ? 4 : 0.2;
  });
  return (
    <mesh ref={ref} position={p}>
      <sphereGeometry args={[s, 16, 10]} />
      <meshStandardMaterial color={c} emissive={c} emissiveIntensity={3} toneMapped={false} userData={{ led: true }} />
    </mesh>
  );
}
function Spin({ speed, children, axis = 'y' }: { speed: number; children: ReactNode; axis?: 'x' | 'y' | 'z' }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation[axis] += dt * speed;
  });
  return <group ref={ref}>{children}</group>;
}
/** row of pin headers */
function Pins({ n, p, rot }: { n: number; p: V3; rot?: V3 }) {
  return (
    <group position={p} rotation={rot}>
      <Box a={[n * 0.1, 0.08, 0.08]} m={M.absBlack} />
      {Array.from({ length: n }, (_, i) => (
        <Box key={i} a={[0.025, 0.2, 0.025]} m={M.gold} p={[-n * 0.05 + 0.05 + i * 0.1, 0.06, 0]} />
      ))}
    </group>
  );
}
function TermBlock({ n, p, rot, m = M.terminal }: { n: number; p: V3; rot?: V3; m?: Mat }) {
  return (
    <group position={p} rotation={rot}>
      <Box a={[n * 0.2, 0.18, 0.2]} m={m} />
      {Array.from({ length: n }, (_, i) => (
        <Cyl key={i} r={0.045} h={0.04} m={M.steel} p={[-n * 0.1 + 0.1 + i * 0.2, 0.1, 0.03]} s={12} />
      ))}
    </group>
  );
}
function Gland({ p, rot, r = 0.13 }: { p: V3; rot?: V3; r?: number }) {
  return (
    <group position={p} rotation={rot}>
      <Cyl r={r} h={0.12} m={M.absBlack} s={6} />
      <Cyl r={r * 0.85} rt={r * 0.7} h={0.16} m={M.absBlack} p={[0, -0.13, 0]} />
    </group>
  );
}
/** barbed hose fitting along +x */
function Barb({ p, r = 0.1, len = 0.4, m = M.pvc }: { p: V3; r?: number; len?: number; m?: Mat }) {
  return (
    <group position={p} rotation={[0, 0, -H]}>
      {[0, 1, 2].map(i => (
        <Cyl key={i} r={r * 1.15} rt={r * 0.85} h={len / 3} m={m} p={[0, (i + 0.5) * (len / 3), 0]} />
      ))}
    </group>
  );
}

/* ---------- the eight devices ---------- */
function controller(): ModelDef {
  const W = 3, Hh = 3.8, D = 1.1, t = 0.1;
  return {
    floor: -2.6,
    cam: 11,
    ty: 0.6,
    parts: [
      {
        id: 'solar', pos: [0, 3.2, -0.9], ex: [0, 1.5, -1.6], lab: [0, 0.4, 0.4], rot: [-0.55, 0, 0],
        el: (
          <group>
            <RB a={[3.8, 2.4, 0.09]} r={0.03} m={M.alu} />
            <mesh position={[0, 0, 0.047]} material={M.solar}>
              <planeGeometry args={[3.66, 2.26]} />
            </mesh>
            <Box a={[0.12, 0.12, 1.1]} m={M.alu} p={[0, -0.7, -0.55]} />
            <Box a={[1.2, 0.1, 0.1]} m={M.alu} p={[0, -0.7, -0.08]} />
            <Wire pts={[[1.6, -1.1, -0.1], [1.7, -1.6, 0.1], [1.4, -2.0, 0.6]]} r={0.025} m={M.absBlack} />
          </group>
        ),
      },
      {
        id: 'box', pos: [0, 0, 0], ex: [0, 0, -1.1], lab: [-1.75, 1.6, 0],
        el: (
          <group>
            <RB a={[W, Hh, t]} r={0.04} m={M.abs} p={[0, 0, -D / 2]} />
            <RB a={[t, Hh, D]} r={0.04} m={M.abs} p={[-W / 2, 0, 0]} />
            <RB a={[t, Hh, D]} r={0.04} m={M.abs} p={[W / 2, 0, 0]} />
            <RB a={[W, t, D]} r={0.04} m={M.abs} p={[0, Hh / 2, 0]} />
            <RB a={[W, t, D]} r={0.04} m={M.abs} p={[0, -Hh / 2, 0]} />
            {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, y], i) => (
              <group key={i}>
                <Box a={[0.4, 0.3, 0.08]} m={M.abs} p={[x * (W / 2 + 0.2), y * (Hh / 2 - 0.35), -D / 2]} />
                <Cyl r={0.06} h={0.1} m={M.steel} p={[x * (W / 2 + 0.24), y * (Hh / 2 - 0.35), -D / 2 + 0.05]} rot={[H, 0, 0]} />
              </group>
            ))}
            <Box a={[W - 0.3, Hh - 0.3, 0.03]} m={M.alu} p={[0, 0, -D / 2 + 0.07]} />
            <Wire pts={[[-0.4, -0.2, -0.38], [-0.3, -0.7, -0.3], [-0.2, -1.6, -0.3]]} r={0.025} m={M.red} />
            <Wire pts={[[-0.3, -0.2, -0.38], [-0.15, -0.7, -0.3], [-0.05, -1.6, -0.3]]} r={0.025} m={M.absBlack} />
          </group>
        ),
      },
      {
        id: 'lid', pos: [0, 0, D / 2 + 0.06], ex: [0, 0, 2.4], lab: [0, 2.05, 0],
        el: (
          <group>
            <RB a={[W + 0.04, Hh + 0.04, 0.1]} r={0.05} m={M.lid} />
            {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, y], i) => (
              <Cyl key={i} r={0.07} h={0.06} m={M.steel} p={[x * (W / 2 - 0.15), y * (Hh / 2 - 0.15), 0.06]} rot={[H, 0, 0]} />
            ))}
          </group>
        ),
      },
      {
        id: 'mcu', pos: [-0.72, 0.85, -0.38], ex: [-1.3, 0.9, 1.9], lab: [0, 1.05, 0.2],
        el: (
          <group>
            <Box a={[1.25, 1.7, 0.05]} m={M.pcb} />
            <Box a={[0.72, 0.95, 0.04]} m={M.pcbBlack} p={[0, 0.25, 0.045]} />
            <Box a={[0.6, 0.62, 0.07]} m={M.steel} p={[0, 0.15, 0.1]} />
            {[0, 1, 2, 3].map(i => (
              <Box key={i} a={[0.5, 0.025, 0.01]} m={M.gold} p={[0, 0.55 + i * 0.045, 0.07]} />
            ))}
            <Box a={[0.26, 0.12, 0.14]} m={M.steel} p={[0, -0.78, 0.1]} />
            <Pins n={10} p={[-0.52, -0.2, 0.08]} rot={[0, 0, H]} />
            <Pins n={10} p={[0.52, -0.2, 0.08]} rot={[0, 0, H]} />
            <Led p={[0.35, -0.6, 0.06]} c="#ff3b30" />
            <Led p={[-0.35, -0.6, 0.06]} c="#3b82ff" blink={6} />
          </group>
        ),
      },
      {
        id: 'relays', pos: [0.72, 0.85, -0.38], ex: [1.4, 0.9, 1.9], lab: [0, 1.05, 0.3],
        el: (
          <group>
            <Box a={[1.25, 1.7, 0.05]} m={M.pcb} />
            {Array.from({ length: 6 }, (_, i) => {
              const x = (i % 2) * 0.55 - 0.27, y = 0.55 - Math.floor(i / 2) * 0.52;
              return (
                <group key={i}>
                  <mesh position={[x, y, 0.2]} material={[M.relayBlue, M.relayBlue, M.relayBlue, M.relayBlue, M.relay, M.relayBlue]}>
                    <boxGeometry args={[0.42, 0.36, 0.34]} />
                  </mesh>
                  <Led p={[x + 0.16, y - 0.22, 0.04]} c="#38ff7a" s={0.025} />
                </group>
              );
            })}
            <TermBlock n={6} p={[0, -0.78, 0.1]} m={M.blue} />
          </group>
        ),
      },
      {
        id: 'battery', pos: [0, -1.05, -0.2], ex: [0, -1.1, 2.3], lab: [0, 0.6, 0.3],
        el: (
          <group>
            <mesh material={[M.batteryBlue, M.batteryBlue, M.batteryBlue, M.batteryBlue, M.battery, M.batteryBlue]}>
              <boxGeometry args={[2.3, 0.9, 0.6]} />
            </mesh>
            <Cyl r={0.08} h={0.12} m={M.red} p={[-0.85, 0.5, 0]} />
            <Cyl r={0.08} h={0.12} m={M.absBlack} p={[0.85, 0.5, 0]} />
            <Cyl r={0.05} h={0.08} m={M.brass} p={[-0.85, 0.58, 0]} />
            <Cyl r={0.05} h={0.08} m={M.brass} p={[0.85, 0.58, 0]} />
          </group>
        ),
      },
      {
        id: 'lora', pos: [1.05, 1.9, 0], ex: [0.9, 1.6, 0.4], lab: [0, 1.5, 0],
        el: (
          <group>
            <Cyl r={0.12} h={0.12} m={M.brass} s={6} p={[0, 0.1, 0]} />
            <Cyl r={0.07} h={0.2} m={M.chrome} p={[0, 0.25, 0]} />
            <Cyl r={0.07} rt={0.05} h={1.9} m={M.absBlack} p={[0, 1.3, 0]} />
          </group>
        ),
      },
      {
        id: 'glands', pos: [0, -1.95, 0], ex: [0, -1.3, 0.6], lab: [0, -0.6, 0],
        el: (
          <group>
            {[-0.9, -0.3, 0.3, 0.9].map((x, i) => (
              <group key={i}>
                <Gland p={[x, -0.06, 0]} rot={[Math.PI, 0, 0]} />
                <Wire pts={[[x, 0, 0], [x, -0.5, 0], [x + 0.1 * (i - 1.5), -0.8, 0.3]]} r={0.04} m={[M.absBlack, M.blue, M.absDark, M.absBlack][i]} />
              </group>
            ))}
          </group>
        ),
      },
    ],
  };
}

function lineValve(): ModelDef {
  return {
    floor: -1.2,
    cam: 9,
    ty: 0.6,
    parts: [
      {
        id: 'body', pos: [0, 0, 0], ex: [0, -0.9, 0], lab: [0, -0.9, 0.6],
        el: (
          <group>
            <Cyl r={0.78} h={0.9} m={M.pvcGrey} />
            <Cyl r={0.48} h={3.2} m={M.pvcGrey} rot={[0, 0, H]} />
            <Threads r={0.5} len={0.5} n={6} m={M.pvc} p={[-1.85, 0, 0]} rot={[0, 0, H]} />
            <Threads r={0.5} len={0.5} n={6} m={M.pvc} p={[1.85, 0, 0]} rot={[0, 0, H]} />
            <Cyl r={0.55} h={0.18} m={M.pvcGrey} s={8} p={[-1.5, 0, 0]} rot={[0, 0, H]} />
            <Cyl r={0.55} h={0.18} m={M.pvcGrey} s={8} p={[1.5, 0, 0]} rot={[0, 0, H]} />
            <mesh position={[0.25, 0, 0.5]} rotation={[H, 0, -H]} material={M.pvc}>
              <coneGeometry args={[0.1, 0.22, 3]} />
            </mesh>
            <Box a={[0.4, 0.04, 0.02]} m={M.pvc} p={[0, 0, 0.49]} />
            <Cyl r={0.82} h={0.06} m={M.pvcGrey} p={[0, 0.45, 0]} />
          </group>
        ),
      },
      {
        id: 'diaphragm', pos: [0, 0.5, 0], ex: [0, 0.5, 2.0], lab: [0, 0.35, 0],
        el: (
          <group>
            <Cyl r={0.76} h={0.05} m={M.rubber} />
            <Cyl r={0.3} rt={0.25} h={0.14} m={M.rubber} p={[0, 0.06, 0]} />
            <Cyl r={0.06} h={0.1} m={M.steel} p={[0, 0.16, 0]} />
          </group>
        ),
      },
      {
        id: 'spring', pos: [0, 0.75, 0], ex: [-1.6, 1.0, 1.4], lab: [0, 0.45, 0],
        el: <Spring r={0.18} h={0.45} turns={6} t={0.025} m={M.steel} />,
      },
      {
        id: 'bonnet', pos: [0, 0.72, 0], ex: [0, 1.4, 0], lab: [0, 0.75, 0],
        el: (
          <group>
            <Cyl r={0.82} h={0.22} m={M.pvcGrey} />
            <mesh position={[0, 0.11, 0]} material={M.pvcGrey} scale={[1, 0.38, 1]}>
              <sphereGeometry args={[0.72, 40, 20, 0, Math.PI * 2, 0, H]} />
            </mesh>
            {Array.from({ length: 6 }, (_, i) => {
              const a = (i / 6) * Math.PI * 2;
              return <Cyl key={i} r={0.1} h={0.24} m={M.pvcGrey} p={[Math.cos(a) * 0.82, 0, Math.sin(a) * 0.82]} />;
            })}
          </group>
        ),
      },
      {
        id: 'screws', pos: [0, 0.86, 0], ex: [0, 2.5, 0], lab: [0.9, 0.3, 0],
        el: (
          <group>
            {Array.from({ length: 6 }, (_, i) => {
              const a = (i / 6) * Math.PI * 2;
              return (
                <group key={i} position={[Math.cos(a) * 0.82, 0, Math.sin(a) * 0.82]}>
                  <Cyl r={0.07} h={0.06} m={M.steel} s={6} />
                  <Cyl r={0.03} h={0.4} m={M.steel} p={[0, -0.22, 0]} />
                </group>
              );
            })}
          </group>
        ),
      },
      {
        id: 'solenoid', pos: [0.45, 1.12, 0], ex: [1.6, 1.4, 0.3], lab: [0, 0.75, 0],
        el: (
          <group>
            <Threads r={0.13} len={0.2} n={4} m={M.brass} p={[0, -0.05, 0]} />
            <Cyl r={0.26} h={0.6} m={M.absBlack} p={[0, 0.35, 0]} />
            <Cyl r={0.28} h={0.05} m={M.absBlack} p={[0, 0.66, 0]} />
            <Wire pts={[[0.15, 0.55, 0.15], [0.5, 0.7, 0.4], [0.9, 0.3, 0.7]]} r={0.025} m={M.red} />
            <Wire pts={[[0.15, 0.5, -0.1], [0.55, 0.6, 0.1], [1.0, 0.25, 0.5]]} r={0.025} m={M.absBlack} />
          </group>
        ),
      },
      {
        id: 'flow', pos: [-0.25, 1.05, 0], ex: [-0.3, 2.3, 0], lab: [0, 0.7, 0],
        el: (
          <group>
            <Threads r={0.06} len={0.4} n={6} m={M.steel} />
            <Cyl r={0.08} h={0.25} m={M.pvcPurple} p={[0, 0.3, 0]} />
            <Box a={[0.6, 0.1, 0.12]} m={M.pvcPurple} p={[0, 0.45, 0]} />
          </group>
        ),
      },
      {
        id: 'bleed', pos: [0.55, 0.55, 0.62], ex: [0.9, 0.4, 1.4], lab: [0, 0.3, 0],
        el: (
          <group rotation={[H, 0, 0]}>
            <Threads r={0.05} len={0.2} n={4} m={M.brass} />
            <Cyl r={0.09} h={0.08} m={M.brass} s={6} p={[0, 0.14, 0]} />
            <Box a={[0.3, 0.05, 0.05]} m={M.pvcGrey} p={[0, 0.2, 0]} />
          </group>
        ),
      },
    ],
  };
}

function palmValve(): ModelDef {
  return {
    floor: -1.6,
    cam: 8,
    ty: 0,
    parts: [
      {
        id: 'body', pos: [0, 0, 0], ex: [0, 0, 0], lab: [0, -0.55, 0.4],
        el: (
          <group>
            <Cyl r={0.34} h={0.55} m={M.pvc} />
            <Cyl r={0.16} h={1.2} m={M.pvc} rot={[0, 0, H]} />
            <Barb p={[0.55, 0, 0]} r={0.1} len={0.4} />
            <group rotation={[0, Math.PI, 0]}>
              <Barb p={[0.55, 0, 0]} r={0.1} len={0.4} />
            </group>
            <Cyl r={0.36} h={0.08} m={M.pvc} p={[0, 0.28, 0]} />
          </group>
        ),
      },
      {
        id: 'coil', pos: [0, 0.58, 0], ex: [0, 1.0, 0], lab: [0, 0.55, 0],
        el: (
          <group>
            <Cyl r={0.22} h={0.42} m={M.absBlack} />
            <Cyl r={0.24} h={0.04} m={M.absBlack} p={[0, 0.22, 0]} />
            <Wire pts={[[0.1, 0.1, 0.18], [0.4, 0.3, 0.4], [0.9, 0.1, 0.6]]} r={0.02} m={M.red} />
            <Wire pts={[[-0.05, 0.1, 0.2], [0.3, 0.25, 0.5], [0.85, 0.05, 0.7]]} r={0.02} m={M.absBlack} />
          </group>
        ),
      },
      {
        id: 'inlet', pos: [-1.0, 0, 0], ex: [-0.9, 0, 0], lab: [-0.6, 0.25, 0],
        el: <Wire pts={[[0.05, 0, 0], [-0.6, 0, 0], [-1.3, -0.3, 0.3], [-1.8, -0.9, 0.6]]} r={0.1} m={M.rubber} />,
      },
      {
        id: 'outlet', pos: [1.0, 0, 0], ex: [0.9, 0, 0], lab: [0.5, 0.25, 0],
        el: <Wire pts={[[-0.05, 0, 0], [0.5, 0, 0], [0.9, -0.5, -0.4], [0.6, -1.2, -1.2]]} r={0.1} m={M.rubber} />,
      },
      {
        id: 'bubbler', pos: [0.3, -1.25, -1.6], ex: [0.4, -0.3, -1.0], lab: [0, 0.35, 0],
        el: (
          <group>
            <Torus r={1.0} t={0.06} m={M.rubber} rot={[H, 0, 0]} />
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i / 12) * Math.PI * 2;
              return <Led key={i} p={[Math.cos(a) * 1.0, -0.06, Math.sin(a) * 1.0]} c="#5fd3ff" s={0.035} blink={3 + (i % 3)} />;
            })}
            <Cyl r={0.32} rt={0.26} h={0.9} m={phys({ color: '#7a5a3a', roughness: 0.95 })} p={[0, 0.4, 0]} s={12} />
          </group>
        ),
      },
      {
        id: 'stake', pos: [0, -0.5, 0], ex: [0, -0.7, 0], lab: [0.3, -0.4, 0],
        el: (
          <group>
            <Box a={[0.5, 0.08, 0.3]} m={M.green} p={[0, 0.18, 0]} />
            <mesh position={[0, -0.4, 0]} rotation={[Math.PI, 0, 0]} material={M.green}>
              <coneGeometry args={[0.1, 1.1, 4]} />
            </mesh>
          </group>
        ),
      },
    ],
  };
}

function lineNode(): ModelDef {
  const W = 3.2, Hh = 2.2, D = 0.9;
  return {
    floor: -1.4,
    cam: 9,
    ty: 0.3,
    parts: [
      {
        id: 'lid', pos: [0, D / 2 + 0.05, 0], ex: [0, 2.2, 0], lab: [0, 0.3, 0],
        el: (
          <group>
            <RB a={[W + 0.06, 0.12, Hh + 0.06]} r={0.05} m={M.absDark} />
            <Box a={[W - 0.2, 0.03, Hh - 0.2]} m={M.rubber} p={[0, -0.07, 0]} />
            {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z], i) => (
              <Cyl key={i} r={0.07} h={0.04} m={M.steel} p={[x * (W / 2 - 0.15), 0.07, z * (Hh / 2 - 0.15)]} />
            ))}
          </group>
        ),
      },
      {
        id: 'box', pos: [0, 0, 0], ex: [0, -0.4, 0], lab: [-1.4, -0.3, 1.2],
        el: (
          <group>
            <RB a={[W, 0.1, Hh]} r={0.04} m={M.absDark} p={[0, -D / 2, 0]} />
            <RB a={[0.1, D, Hh]} r={0.04} m={M.absDark} p={[-W / 2, 0, 0]} />
            <RB a={[0.1, D, Hh]} r={0.04} m={M.absDark} p={[W / 2, 0, 0]} />
            <RB a={[W, D, 0.1]} r={0.04} m={M.absDark} p={[0, 0, -Hh / 2]} />
            <RB a={[W, D, 0.1]} r={0.04} m={M.absDark} p={[0, 0, Hh / 2]} />
            {[-1.1, -0.4, 0.3, 1.0].map((x, i) => (
              <Gland key={i} p={[x, -0.1, Hh / 2 + 0.1]} rot={[H, 0, 0]} r={0.11} />
            ))}
          </group>
        ),
      },
      {
        id: 'board', pos: [0, -0.32, -0.1], ex: [0, 0.8, -0.2], lab: [0, 0.3, -0.6],
        el: (
          <group>
            <Box a={[2.8, 0.05, 1.5]} m={M.pcb} />
            {Array.from({ length: 16 }, (_, i) => (
              <Box key={i} a={[0.22, 0.06, 0.16]} m={M.pcbBlack} p={[-1.05 + (i % 8) * 0.3, 0.05, -0.35 + Math.floor(i / 8) * 0.35]} />
            ))}
            <Box a={[0.5, 0.08, 0.5]} m={M.pcbBlack} p={[1.0, 0.06, 0.45]} />
            <Cyl r={0.12} h={0.25} m={M.alu} p={[0.3, 0.15, 0.45]} />
          </group>
        ),
      },
      {
        id: 'outputs', pos: [0, -0.2, 0.75], ex: [0, 0.2, 1.6], lab: [0, 0.35, 0],
        el: (
          <group>
            <TermBlock n={12} p={[0, 0, 0]} />
            {Array.from({ length: 12 }, (_, i) => (
              <Wire key={i} pts={[[-1.1 + i * 0.2, 0.05, 0.1], [-1.1 + i * 0.19, 0.0, 0.35], [-0.9 + i * 0.16, -0.08, 0.5]]} r={0.022} m={[M.red, M.absBlack, M.blue, M.yellow][i % 4]} />
            ))}
          </group>
        ),
      },
      {
        id: 'radio', pos: [-1.1, -0.18, -0.6], ex: [-1.5, 1.4, -0.6], lab: [0, 1.4, 0],
        el: (
          <group>
            <Box a={[0.6, 0.06, 0.45]} m={M.pcbBlack} />
            <Box a={[0.4, 0.06, 0.3]} m={M.steel} p={[0, 0.06, 0]} />
            <Cyl r={0.06} h={0.9} m={M.absBlack} p={[0.2, 0.5, 0]} />
            <Cyl r={0.05} rt={0.035} h={1.2} m={M.absBlack} p={[0.2, 1.4, 0]} />
          </group>
        ),
      },
      {
        id: 'leds', pos: [1.2, -0.26, -0.6], ex: [1.5, 1.2, -0.4], lab: [0, 0.3, 0],
        el: (
          <group>
            <Box a={[0.55, 0.04, 0.2]} m={M.pcbBlack} />
            <Led p={[-0.18, 0.05, 0]} c="#38ff7a" />
            <Led p={[0, 0.05, 0]} c="#3b82ff" blink={5} />
            <Led p={[0.18, 0.05, 0]} c="#ffb020" blink={9} />
          </group>
        ),
      },
    ],
  };
}

function pump(): ModelDef {
  return {
    floor: -3.2,
    cam: 13,
    ty: 0,
    parts: [
      {
        id: 'discharge', pos: [0, 2.6, 0], ex: [0, 1.0, 0], lab: [0, 0.6, 0],
        el: (
          <group>
            <Cyl r={0.42} rt={0.3} h={0.35} m={M.steel} />
            <Cyl r={0.34} h={0.2} m={M.brass} s={6} p={[0, 0.27, 0]} />
            <Threads r={0.24} len={0.35} n={6} m={M.brass} p={[0, 0.55, 0]} />
          </group>
        ),
      },
      {
        id: 'pressure', pos: [0.55, 2.95, 0], ex: [1.5, 1.6, 0.4], lab: [0, 0.75, 0],
        el: (
          <group>
            <Cyl r={0.05} h={0.3} m={M.brass} rot={[0, 0, H]} p={[-0.15, 0, 0]} />
            <Cyl r={0.33} h={0.14} m={M.steel} p={[0.1, 0.3, 0]} rot={[H, 0, 0]} />
            <mesh position={[0.1, 0.3, 0.075]} material={M.gauge}>
              <circleGeometry args={[0.29, 40]} />
            </mesh>
            <mesh position={[0.1, 0.3, 0.08]} material={M.glass}>
              <circleGeometry args={[0.3, 40]} />
            </mesh>
            <Cyl r={0.06} h={0.25} m={M.brass} p={[0.1, 0.05, 0]} />
          </group>
        ),
      },
      {
        id: 'stages', pos: [0, 1.25, 0], ex: [0, 0.4, 0], lab: [-0.75, 0, 0],
        el: (
          <group>
            {Array.from({ length: 6 }, (_, i) => (
              <group key={i} position={[0, -1 + i * 0.4, 0]}>
                <Cyl r={0.45} h={0.36} m={M.steel} />
                <Torus r={0.45} t={0.025} m={M.chrome} p={[0, 0.19, 0]} rot={[H, 0, 0]} />
              </group>
            ))}
          </group>
        ),
      },
      {
        id: 'impeller', pos: [0, 0.6, 0], ex: [2.0, 0.6, 0.4], lab: [0, 0.4, 0],
        el: (
          <Spin speed={6}>
            <Cyl r={0.36} h={0.05} m={M.brass} />
            <Cyl r={0.1} h={0.2} m={M.steel} />
            {Array.from({ length: 7 }, (_, i) => (
              <Box key={i} a={[0.3, 0.12, 0.03]} m={M.brass} p={[Math.cos((i / 7) * 6.283) * 0.2, 0.06, Math.sin((i / 7) * 6.283) * 0.2]} rot={[0, -(i / 7) * 6.283 + 0.6, 0]} />
            ))}
          </Spin>
        ),
      },
      {
        id: 'intake', pos: [0, -0.15, 0], ex: [0, -0.3, 0], lab: [-0.8, 0, 0],
        el: (
          <group>
            <Cyl r={0.4} h={0.6} m={M.absBlack} />
            {Array.from({ length: 16 }, (_, i) => {
              const a = (i / 16) * Math.PI * 2;
              return <Box key={i} a={[0.06, 0.5, 0.05]} m={M.steel} p={[Math.cos(a) * 0.43, 0, Math.sin(a) * 0.43]} rot={[0, -a, 0]} />;
            })}
          </group>
        ),
      },
      {
        id: 'motor', pos: [0, -1.65, 0], ex: [0, -0.9, 0], lab: [-0.8, 0, 0],
        el: (
          <group>
            <Cyl r={0.47} h={2.4} m={M.steel} />
            {[-0.9, -0.3, 0.3, 0.9].map((y, i) => (
              <Torus key={i} r={0.47} t={0.02} m={M.chrome} p={[0, y, 0]} rot={[H, 0, 0]} />
            ))}
            <mesh position={[0, -1.3, 0]} material={M.steel} scale={[1, 0.4, 1]}>
              <sphereGeometry args={[0.47, 32, 16, 0, Math.PI * 2, H, H]} />
            </mesh>
          </group>
        ),
      },
      {
        id: 'cable', pos: [0.5, 0, 0], ex: [0.4, 0, 0], lab: [0.3, 0.8, 0],
        el: <Wire pts={[[0, -1.2, 0], [0.05, 0.5, 0.05], [0.1, 2.5, 0.1], [0.7, 3.2, 0.2], [1.6, 3.0, 0.2]]} r={0.05} m={M.absBlack} />,
      },
      {
        id: 'vfd', pos: [2.6, 1.6, -0.3], ex: [1.4, 0.4, -0.4], lab: [0, 1.35, 0.3],
        el: (
          <group>
            <RB a={[1.5, 2.2, 0.8]} r={0.08} m={M.abs} />
            {Array.from({ length: 9 }, (_, i) => (
              <Box key={i} a={[0.04, 2.0, 0.3]} m={M.alu} p={[-0.64 + i * 0.16, 0, -0.55]} />
            ))}
            <RB a={[1.1, 0.7, 0.06]} r={0.03} m={M.absBlack} p={[0, 0.5, 0.41]} />
            <mesh position={[0, 0.55, 0.445]} material={M.vfd}>
              <planeGeometry args={[0.9, 0.45]} />
            </mesh>
            {[[-0.3, 0], [0, 0], [0.3, 0], [-0.3, -0.3], [0, -0.3], [0.3, -0.3]].map(([x, y], i) => (
              <Cyl key={i} r={0.08} h={0.06} m={i === 2 ? M.green : i === 5 ? M.red : M.absDark} p={[x, y - 0.15, 0.42]} rot={[H, 0, 0]} />
            ))}
            <Led p={[0.55, 0.95, 0.42]} c="#38ff7a" blink={2} s={0.03} />
            <Gland p={[0, -1.12, 0]} rot={[Math.PI, 0, 0]} r={0.12} />
          </group>
        ),
      },
    ],
  };
}

function flowMeter(): ModelDef {
  return {
    floor: -0.9,
    cam: 8,
    ty: 0.4,
    parts: [
      {
        id: 'lid', pos: [0, 0.95, -0.55], ex: [0, 1.4, -0.6], lab: [0, 0.4, 0], rot: [-0.25, 0, 0],
        el: (
          <group>
            <Cyl r={0.72} h={0.08} m={M.absBlack} p={[0, 0, 0.55]} />
            <Cyl r={0.08} h={0.4} m={M.absBlack} rot={[0, 0, H]} />
          </group>
        ),
      },
      {
        id: 'register', pos: [0, 0.68, 0], ex: [0, 0.9, 0], lab: [-0.9, 0.2, 0],
        el: (
          <group>
            <Cyl r={0.7} h={0.36} m={M.absBlack} />
            <mesh position={[0, 0.185, 0]} rotation={[-H, 0, 0]} material={M.meter}>
              <circleGeometry args={[0.58, 48]} />
            </mesh>
            <mesh position={[0, 0.2, 0]} scale={[1, 0.15, 1]} material={M.glass}>
              <sphereGeometry args={[0.6, 40, 16, 0, Math.PI * 2, 0, H]} />
            </mesh>
            <Torus r={0.62} t={0.05} m={M.absBlack} p={[0, 0.19, 0]} rot={[H, 0, 0]} />
          </group>
        ),
      },
      {
        id: 'pulse', pos: [0.78, 0.68, 0], ex: [1.1, 0.7, 0.4], lab: [0, 0.35, 0],
        el: (
          <group>
            <RB a={[0.3, 0.3, 0.4]} r={0.06} m={M.absBlack} />
            <Led p={[0.16, 0.1, 0.1]} c="#ff3b30" blink={8} s={0.025} />
            <Wire pts={[[0.1, 0, 0], [0.6, -0.1, 0.2], [1.1, -0.6, 0.5]]} r={0.03} m={M.absBlack} />
          </group>
        ),
      },
      {
        id: 'impeller', pos: [0, 0, 0], ex: [0, 0.1, 1.6], lab: [0, 0.5, 0],
        el: (
          <group rotation={[0, 0, H]}>
            <Spin speed={9}>
              <Cyl r={0.06} h={0.7} m={M.steel} />
              {Array.from({ length: 6 }, (_, i) => (
                <Box key={i} a={[0.34, 0.5, 0.03]} m={M.absDark} p={[Math.cos((i / 6) * 6.283) * 0.18, 0, Math.sin((i / 6) * 6.283) * 0.18]} rot={[0.35, -(i / 6) * 6.283, 0]} />
              ))}
            </Spin>
          </group>
        ),
      },
      {
        id: 'body', pos: [0, 0, 0], ex: [0, -0.3, 0], lab: [0, -0.6, 0.5],
        el: (
          <group>
            <Cyl r={0.42} h={2.0} m={M.brass} rot={[0, 0, H]} />
            <Cyl r={0.62} h={0.55} m={M.brass} />
            <Cyl r={0.68} h={0.1} m={M.brass} p={[0, 0.3, 0]} />
            <Cyl r={0.5} h={0.14} m={M.brass} s={6} p={[-0.95, 0, 0]} rot={[0, 0, H]} />
            <Cyl r={0.5} h={0.14} m={M.brass} s={6} p={[0.95, 0, 0]} rot={[0, 0, H]} />
            <mesh position={[0.3, 0, 0.43]} rotation={[H, 0, -H]} material={M.absDark}>
              <coneGeometry args={[0.08, 0.2, 3]} />
            </mesh>
          </group>
        ),
      },
      {
        id: 'unions', pos: [0, 0, 0], ex: [0, -0.9, 0.6], lab: [1.6, 0.4, 0],
        el: (
          <group>
            {[-1, 1].map(s => (
              <group key={s}>
                <Cyl r={0.52} h={0.3} m={M.brass} s={8} p={[s * 1.18, 0, 0]} rot={[0, 0, H]} />
                <Threads r={0.36} len={0.5} n={6} m={M.brass} p={[s * 1.58, 0, 0]} rot={[0, 0, H]} />
              </group>
            ))}
          </group>
        ),
      },
    ],
  };
}
function ecSensor(): ModelDef {
  return {
    floor: -0.8,
    cam: 7,
    ty: 0.8,
    parts: [
      {
        id: 'cable', pos: [0, 2.35, 0], ex: [0, 1.0, 0], lab: [0.4, 0.4, 0],
        el: (
          <group>
            <Cyl r={0.17} h={0.25} m={M.absBlack} s={6} />
            <Wire pts={[[0, 0.1, 0], [0, 0.6, 0], [0.4, 1.1, 0.2], [1.2, 1.3, 0.3]]} r={0.06} m={M.absBlack} />
          </group>
        ),
      },
      {
        id: 'probe', pos: [0, 1.45, 0], ex: [0, 0.6, 0], lab: [-0.45, 0.3, 0],
        el: (
          <group>
            <Cyl r={0.2} h={1.5} m={M.absBlack} />
            {Array.from({ length: 6 }, (_, i) => (
              <Torus key={i} r={0.205} t={0.012} m={M.absDark} p={[0, 0.2 + i * 0.08, 0]} rot={[H, 0, 0]} />
            ))}
            <Cyl r={0.26} h={0.16} m={M.absBlack} s={6} p={[0, -0.6, 0]} />
            <Threads r={0.19} len={0.22} n={5} m={M.absDark} p={[0, -0.8, 0]} />
          </group>
        ),
      },
      {
        id: 'oring', pos: [0, 0.6, 0], ex: [0.9, 0.5, 0.4], lab: [0, 0.25, 0],
        el: <Torus r={0.2} t={0.035} m={M.rubber} rot={[H, 0, 0]} />,
      },
      {
        id: 'electrodes', pos: [0, 0.15, 0], ex: [0, -0.2, 1.4], lab: [0, -0.5, 0],
        el: (
          <group>
            <Cyl r={0.17} h={0.1} m={M.absBlack} p={[0, 0.25, 0]} />
            <Cyl r={0.04} h={0.6} m={M.graphite} p={[-0.08, -0.05, 0]} />
            <Cyl r={0.04} h={0.6} m={M.graphite} p={[0.08, -0.05, 0]} />
            {Array.from({ length: 4 }, (_, i) => {
              const a = (i / 4) * Math.PI * 2 + 0.6;
              return <Box key={i} a={[0.03, 0.62, 0.03]} m={M.absBlack} p={[Math.cos(a) * 0.17, -0.05, Math.sin(a) * 0.17]} />;
            })}
          </group>
        ),
      },
      {
        id: 'temp', pos: [0, 0.15, 0.06], ex: [0.8, -0.2, 1.2], lab: [0, -0.5, 0],
        el: <Cyl r={0.025} h={0.6} m={M.steel} p={[0, -0.05, 0]} />,
      },
      {
        id: 'tee', pos: [0, 0, 0], ex: [0, -0.6, 0], lab: [-1.2, 0.3, 0],
        el: (
          <group>
            <Cyl r={0.42} h={2.4} m={M.pvc} rot={[0, 0, H]} />
            <Cyl r={0.48} h={0.3} m={M.pvc} p={[-1.05, 0, 0]} rot={[0, 0, H]} />
            <Cyl r={0.48} h={0.3} m={M.pvc} p={[1.05, 0, 0]} rot={[0, 0, H]} />
            <Cyl r={0.34} h={0.7} m={M.pvc} p={[0, 0.4, 0]} />
            <Cyl r={0.38} h={0.12} m={M.pvc} p={[0, 0.7, 0]} />
          </group>
        ),
      },
    ],
  };
}

function soilProbe(): ModelDef {
  const ring = (y: number) => (
    <group>
      <Cyl r={0.2} h={0.32} m={M.sensorBand} p={[0, y, 0]} />
      <Torus r={0.2} t={0.018} m={M.copper} p={[0, y + 0.1, 0]} rot={[H, 0, 0]} />
      <Torus r={0.2} t={0.018} m={M.copper} p={[0, y - 0.1, 0]} rot={[H, 0, 0]} />
    </group>
  );
  return {
    floor: -3.4,
    cam: 13.5,
    ty: 0.7,
    parts: [
      {
        id: 'antenna', pos: [0.25, 3.05, 0], ex: [0.6, 1.1, 0], lab: [0, 1.0, 0],
        el: (
          <group>
            <Cyl r={0.06} h={0.15} m={M.brass} s={6} />
            <Cyl r={0.05} rt={0.035} h={1.4} m={M.absBlack} p={[0, 0.75, 0]} />
          </group>
        ),
      },
      {
        id: 'head', pos: [0, 2.6, 0], ex: [0, 0.7, 0], lab: [-0.7, 0.4, 0],
        el: (
          <group>
            <Cyl r={0.42} rt={0.36} h={0.7} m={M.abs} />
            <mesh position={[0, 0.35, 0]} scale={[1, 0.35, 1]} material={M.abs}>
              <sphereGeometry args={[0.36, 32, 12, 0, Math.PI * 2, 0, H]} />
            </mesh>
            <group position={[-0.05, 0.5, 0.12]} rotation={[-0.5, 0, 0]}>
              <Box a={[0.6, 0.04, 0.45]} m={M.alu} />
              <mesh position={[0, 0.022, 0]} rotation={[-H, 0, 0]} material={M.solar}>
                <planeGeometry args={[0.56, 0.41]} />
              </mesh>
            </group>
            <Led p={[0, 0.1, 0.4]} c="#38ff7a" blink={3} s={0.035} />
          </group>
        ),
      },
      {
        id: 'tube', pos: [0, 0, 0], ex: [0, 0, 0], lab: [0.4, 1.6, 0],
        el: (
          <group>
            <Cyl r={0.17} h={4.6} m={M.pvc} p={[0, -0.05, 0]} />
            {[2.25, 1.0, -0.5].map((y, i) => (
              <Box key={i} a={[0.01, 0.2, 0.06]} m={M.absDark} p={[0, y, 0.17]} />
            ))}
          </group>
        ),
      },
      { id: 's30', pos: [0, 1.2, 0], ex: [1.4, 0.3, 0], lab: [0.5, 0, 0], el: ring(0) },
      { id: 's60', pos: [0, 0, 0], ex: [1.4, 0, 0], lab: [0.5, 0, 0], el: ring(0) },
      { id: 's90', pos: [0, -1.2, 0], ex: [1.4, -0.3, 0], lab: [0.5, 0, 0], el: ring(0) },
      {
        id: 'tip', pos: [0, -2.6, 0], ex: [0, -0.5, 0], lab: [0.4, 0, 0],
        el: (
          <mesh rotation={[Math.PI, 0, 0]} material={M.steel}>
            <coneGeometry args={[0.17, 0.5, 32]} />
          </mesh>
        ),
      },
    ],
  };
}

export const MODELS: Record<string, () => ModelDef> = { controller, lineValve, palmValve, lineNode, pump, flowMeter, ecSensor, soilProbe };
