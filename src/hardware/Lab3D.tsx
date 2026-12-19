/* The 3D hardware lab: turn a device, flip it, take it apart, and drag any part around. */
import * as THREE from 'three';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { ContactShadows, Environment, Html, Lightformer, OrbitControls } from '@react-three/drei';
import { MODELS, type PartGeo } from './models';
import { PARTS } from './parts';

export interface LabProps {
  device: string;
  explode: boolean;
  flip: number;
  auto: boolean;
  reset: number;
  sel: string | null;
  lang: 'en' | 'ar';
  onSelect: (id: string | null) => void;
  onInteract: () => void;
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const GOLD = new THREE.Color('#E0B062');
const BLACK = new THREE.Color('#000000');

function PartNode({ part, name, idx, refs, hot, selected, label, onDown, onHover }: {
  part: PartGeo;
  name: string;
  idx: number;
  refs: React.RefObject<(THREE.Group | null)[]>;
  hot: boolean;
  selected: boolean;
  label: boolean;
  onDown: (i: number, e: ThreeEvent<PointerEvent>) => void;
  onHover: (i: number | null) => void;
}) {
  const g = useRef<THREE.Group>(null!);
  const mats = useRef<THREE.MeshPhysicalMaterial[]>([]);
  useLayoutEffect(() => {
    refs.current[idx] = g.current;
    const list: THREE.MeshPhysicalMaterial[] = [];
    g.current.traverse(o => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true;
      const clone = (x: THREE.Material) => {
        const c = x.clone() as THREE.MeshPhysicalMaterial;
        if (!c.userData.led && 'emissive' in c && !c.emissiveMap) list.push(c);
        return c;
      };
      m.material = Array.isArray(m.material) ? m.material.map(clone) : clone(m.material);
    });
    mats.current = list;
    return () => list.forEach(m => m.dispose());
  }, [idx, refs]);
  useEffect(() => {
    mats.current.forEach(m => {
      m.emissive.copy(selected || hot ? GOLD : BLACK);
      m.emissiveIntensity = selected ? 0.28 : hot ? 0.16 : 0;
    });
  }, [hot, selected]);
  return (
    <group
      ref={g}
      position={part.pos}
      rotation={part.rot}
      onPointerDown={e => onDown(idx, e)}
      onPointerOver={e => {
        e.stopPropagation();
        onHover(idx);
      }}
      onPointerOut={() => onHover(null)}
    >
      {part.el}
      {label && (
        <Html position={part.lab ?? [0, 0.4, 0]} center zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
          <div className={'hwtag' + (selected ? ' on' : '')}>{name}</div>
        </Html>
      )}
    </group>
  );
}

function Device({ device, explode, flip, reset, sel, lang, onSelect, onInteract }: LabProps) {
  const def = useMemo(() => MODELS[device](), [device]);
  const info = PARTS[device];
  const { camera, gl, controls } = useThree() as unknown as { camera: THREE.PerspectiveCamera; gl: THREE.WebGLRenderer; controls: { enabled: boolean; target: THREE.Vector3; update: () => void } | null };
  const root = useRef<THREE.Group>(null!);
  const refs = useRef<(THREE.Group | null)[]>([]);
  const drags = useRef(def.parts.map(() => new THREE.Vector3()));
  const tt = useRef(0);
  const resetting = useRef(false);
  const [hot, setHot] = useState<number | null>(null);
  const drag = useRef<null | { i: number; start: THREE.Vector3; base: THREE.Vector3; x: number; y: number; moved: boolean }>(null);
  const plane = useMemo(() => new THREE.Plane(), []);

  // frame the camera on this device
  useEffect(() => {
    const d = def.cam * 1.5;
    camera.position.set(d * 0.55, (def.ty ?? 0) + d * 0.32, d * 0.78);
    if (controls) {
      controls.target.set(0, def.ty ?? 0, 0);
      controls.update();
    }
  }, [def, camera, controls]);

  useEffect(() => {
    if (reset) resetting.current = true;
  }, [reset]);

  useEffect(() => {
    document.body.style.cursor = hot != null ? 'grab' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hot]);

  // drag a part on a plane facing the camera
  useEffect(() => {
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
    const move = (ev: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      if (!d.moved && Math.hypot(ev.clientX - d.x, ev.clientY - d.y) < 4) return;
      d.moved = true;
      document.body.style.cursor = 'grabbing';
      const r = gl.domElement.getBoundingClientRect();
      ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      if (!ray.ray.intersectPlane(plane, hit)) return;
      const a = root.current.worldToLocal(hit.clone()), b = root.current.worldToLocal(d.start.clone());
      drags.current[d.i].copy(d.base).add(a.sub(b));
    };
    const up = () => {
      const d = drag.current;
      if (!d) return;
      drag.current = null;
      if (controls) controls.enabled = true;
      document.body.style.cursor = '';
      if (!d.moved) {
        const id = def.parts[d.i].id;
        onSelect(sel === id ? null : id);
      }
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    return () => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
    };
  }, [camera, gl, controls, plane, def, sel, onSelect]);

  const down = (i: number, e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onInteract();
    resetting.current = false;
    plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()).negate(), e.point);
    drag.current = { i, start: e.point.clone(), base: drags.current[i].clone(), x: e.nativeEvent.clientX, y: e.nativeEvent.clientY, moved: false };
    if (controls) controls.enabled = false;
  };

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * 5);
    tt.current += ((explode ? 1 : 0) - tt.current) * k;
    const e = ease(Math.min(1, Math.max(0, tt.current)));
    if (resetting.current) {
      let left = 0;
      drags.current.forEach(v => {
        v.multiplyScalar(1 - k);
        left += v.lengthSq();
      });
      if (left < 1e-5) resetting.current = false;
    }
    def.parts.forEach((p, i) => {
      const o = refs.current[i];
      if (!o) return;
      const d = drags.current[i];
      o.position.set(p.pos[0] + p.ex[0] * e + d.x, p.pos[1] + p.ex[1] * e + d.y, p.pos[2] + p.ex[2] * e + d.z);
    });
    root.current.rotation.y += (flip * Math.PI - root.current.rotation.y) * k;
  });

  return (
    <>
      <group ref={root}>
        {def.parts.map((p, i) => {
          const meta = info.find(m => m.id === p.id);
          return (
            <PartNode
              key={p.id}
              part={p}
              name={meta ? meta.name[lang] : p.id}
              idx={i}
              refs={refs}
              hot={hot === i}
              selected={sel === p.id}
              label={explode || hot === i || sel === p.id}
              onDown={down}
              onHover={setHot}
            />
          );
        })}
      </group>
      <ContactShadows position={[0, def.floor, 0]} opacity={0.55} scale={14} blur={2.4} far={8} resolution={512} color="#000000" />
    </>
  );
}

export default function Lab3D(props: LabProps) {
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [6, 3.5, 8], fov: 34, near: 0.1, far: 100 }} gl={{ antialias: true }} onPointerMissed={() => props.onSelect(null)}>
      <color attach="background" args={['#14110d']} />
      <fog attach="fog" args={['#14110d', 18, 40]} />
      <ambientLight intensity={0.25} />
      <directionalLight position={[4, 8, 5]} intensity={1.6} color="#fff4e2" />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#4a4339']} />
        <Lightformer form="rect" intensity={3} position={[0, 6, -4]} scale={[12, 4, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={2} position={[-6, 2, 0]} rotation-y={Math.PI / 2} scale={[10, 3, 1]} color="#ffdca8" />
        <Lightformer form="rect" intensity={1.6} position={[6, 2, 0]} rotation-y={-Math.PI / 2} scale={[10, 3, 1]} color="#bfe4ff" />
        <Lightformer form="ring" intensity={2.5} position={[0, 3, 7]} scale={5} />
        <Lightformer form="rect" intensity={0.6} position={[0, -5, 0]} rotation-x={-Math.PI / 2} scale={[12, 12, 1]} color="#6b5a40" />
      </Environment>
      <Device key={props.device} {...props} />
      <OrbitControls makeDefault enablePan={false} minDistance={3} maxDistance={22} autoRotate={props.auto} autoRotateSpeed={0.9} enableDamping onStart={props.onInteract} />
    </Canvas>
  );
}
