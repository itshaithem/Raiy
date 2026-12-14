import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Farm } from './Farm';

export default function Scene3D({ visible, onReady }: { visible: boolean; onReady: () => void }) {
  return (
    <Canvas
      // r128 look: no tone mapping, no sRGB conversion (colours used as authored)
      flat
      linear
      dpr={[1, 1.75]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{ fov: 42, near: 0.5, far: 900, position: [-70, 60, 90] }}
      frameloop={visible ? 'always' : 'never'}
      onCreated={() => requestAnimationFrame(() => requestAnimationFrame(onReady))}
    >
      <OrbitControls makeDefault enableDamping dampingFactor={0.08} maxPolarAngle={1.38} minDistance={10} maxDistance={280} target={[0, 0, 0]} />
      <Farm />
    </Canvas>
  );
}
