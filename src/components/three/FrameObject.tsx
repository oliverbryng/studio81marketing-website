import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { FRAME_W, StudioLight, frameGeometry } from './shared';

/*
 * A small 3D still life for inner pages: three nested chrome frames around the real logo.
 * Turns toward the pointer and drifts with scroll. Transparent canvas, so it sits on any dark section.
 */

type Props = { reduced: boolean; active: boolean; variant?: 'logo' | 'empty'; onReady?: () => void };

function LogoPlane() {
  const tex = useTexture('/brand/studio81-logo-white.png');
  const { gl } = useThree();
  useMemo(() => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
  }, [tex, gl]);
  const w = FRAME_W * 0.62;
  return (
    <mesh position={[0, 0, -0.35]}>
      <planeGeometry args={[w, w * (667 / 1400)]} />
      <meshBasicMaterial map={tex} transparent toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

function Still({ reduced, variant }: { reduced: boolean; variant: 'logo' | 'empty' }) {
  const group = useRef<THREE.Group>(null);
  const frames = useRef<(THREE.Mesh | null)[]>([]);
  const geo = useMemo(frameGeometry, []);
  const mat = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: 0x111111, metalness: 1, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 }),
    [],
  );
  const m = useRef({ px: 0, py: 0, tx: 0, ty: 0, scroll: 0 });
  const { scene, size, camera } = useThree();

  // Fit the outer frame to ~90% of the canvas width.
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const visibleAt1 = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * (size.width / size.height);
    cam.position.z = Math.max(6, FRAME_W / 0.9 / visibleAt1);
    cam.updateProjectionMatrix();
  }, [size, camera]);

  useEffect(() => {
    if (reduced) return;
    const move = (e: PointerEvent) => {
      m.current.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      m.current.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const scroll = () => (m.current.scroll = window.scrollY / window.innerHeight);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('scroll', scroll, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('scroll', scroll);
    };
  }, [reduced]);

  useFrame((state, delta) => {
    const s = m.current;
    const k = 1 - Math.pow(0.94, Math.min(delta, 0.05) * 60);
    s.px += (s.tx - s.px) * k;
    s.py += (s.ty - s.py) * k;
    const t = reduced ? 0 : state.clock.elapsedTime;
    if (group.current) {
      group.current.rotation.y = Math.sin(t * 0.25) * 0.22 + s.px * 0.35 + s.scroll * 0.25;
      group.current.rotation.x = Math.cos(t * 0.2) * 0.06 + s.py * 0.18;
    }
    frames.current.forEach((f, i) => {
      if (f) f.rotation.z = Math.sin(t * 0.3 + i) * 0.02 * i;
    });
    scene.environmentRotation.y = t * 0.06 + s.px * 0.4;
  });

  return (
    <group ref={group}>
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            frames.current[i] = el;
          }}
          geometry={geo}
          material={mat}
          position={[0, 0, -i * 0.9]}
          scale={1 - i * 0.14}
        />
      ))}
      {variant === 'logo' && (
        <Suspense fallback={null}>
          <LogoPlane />
        </Suspense>
      )}
    </group>
  );
}

export default function FrameObject({ reduced, active, variant = 'logo', onReady }: Props) {
  // Reduced motion: nothing moves, so render live only while textures/environment settle, then on demand.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setSettled(true), 3000);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <Canvas
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ fov: 30, near: 0.1, far: 50, position: [0, 0, 8] }}
      frameloop={reduced ? (settled ? 'demand' : 'always') : active ? 'always' : 'never'}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 1;
        gl.setClearColor(0x000000, 0);
        onReady?.();
      }}
      aria-hidden="true"
    >
      <StudioLight />
      <Still reduced={reduced} variant={variant} />
    </Canvas>
  );
}
