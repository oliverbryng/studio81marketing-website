import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, useTexture } from '@react-three/drei';
import * as THREE from 'three';

/*
 * "Through the frame" (briefs/v2-art-direction.md).
 * A corridor of glossy black frames in the logo's 2.1:1 proportion, lit only by neutral
 * light-formers so every reflection stays grey. Scroll progress (0 → 1) flies the camera
 * through the corridor until it arrives at the real Studio81 logo.
 */

export type HeroSignal = { progress: number };

const FRAME_W = 4.2;
const FRAME_H = FRAME_W / 2.1; // logo frame proportion (artwork bbox 1848 x 880)
const BORDER = 0.075;
const DEPTH = 0.14;
const SPACING = 7;
const LOGO_W = 3.4;
const LOGO_H = LOGO_W * (667 / 1400);

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function frameGeometry() {
  const w = FRAME_W / 2;
  const h = FRAME_H / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-w, -h);
  shape.lineTo(w, -h);
  shape.lineTo(w, h);
  shape.lineTo(-w, h);
  shape.lineTo(-w, -h);
  const iw = w - BORDER;
  const ih = h - BORDER;
  const hole = new THREE.Path();
  hole.moveTo(-iw, -ih);
  hole.lineTo(-iw, ih);
  hole.lineTo(iw, ih);
  hole.lineTo(iw, -ih);
  hole.lineTo(-iw, -ih);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: DEPTH,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.018,
    bevelSegments: 4,
    curveSegments: 1,
  });
  geo.center();
  return geo;
}

const smooth = (a: number, b: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

type Motion = { eased: number; px: number; py: number; tx: number; ty: number };

function Logo({ z, motion }: { z: number; motion: React.RefObject<Motion> }) {
  const tex = useTexture('/brand/studio81-logo-white.png');
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const { gl } = useThree();
  useMemo(() => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
  }, [tex, gl]);
  useFrame(() => {
    if (mat.current) mat.current.opacity = smooth(0.62, 0.96, motion.current.eased);
  });
  return (
    <mesh position={[0, 0, z]}>
      <planeGeometry args={[LOGO_W, LOGO_H]} />
      <meshBasicMaterial ref={mat} map={tex} transparent opacity={0} toneMapped={false} fog={false} depthWrite={false} />
    </mesh>
  );
}

function Corridor({ signal, count, reduced }: { signal: HeroSignal; count: number; reduced: boolean }) {
  const { camera, scene, size } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const geo = useMemo(frameGeometry, []);
  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: 0x111111,
        metalness: 1,
        roughness: 0.2,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
      }),
    [],
  );

  const layout = useMemo(() => {
    const rand = mulberry32(81);
    const frames = Array.from({ length: count }, (_, i) => {
      const spread = i === 0 ? 0 : Math.min(1, i / 3);
      return {
        pos: [(rand() - 0.5) * 2.4 * spread, (rand() - 0.5) * 1.2 * spread, -i * SPACING] as const,
        scale: i === 0 ? 1 : 0.8 + rand() * 0.6,
        base: [(rand() - 0.5) * 0.18 * spread, (rand() - 0.5) * 0.3 * spread, (rand() - 0.5) * 0.12 * spread] as const,
        phase: rand() * Math.PI * 2,
      };
    });
    const dustCount = count < 10 ? 450 : 900;
    const dust = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dust[i * 3] = (rand() - 0.5) * 16;
      dust[i * 3 + 1] = (rand() - 0.5) * 9;
      dust[i * 3 + 2] = 6 - rand() * (count * SPACING + 18);
    }
    return { frames, dust };
  }, [count]);

  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const dustRef = useRef<THREE.Points>(null);
  const motion = useRef<Motion>({ eased: 0, px: 0, py: 0, tx: 0, ty: 0 });

  const logoZ = -(count - 1) * SPACING - 9;

  // Camera start fits the first frame to ~62% of the width (92% on phones); the end frames the logo.
  const path = useMemo(() => {
    const aspect = size.width / size.height;
    const visibleAt1 = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * aspect;
    const small = size.width < 700;
    const baseZ = Math.max(7.5, FRAME_W / (small ? 0.92 : 0.62) / visibleAt1);
    const logoDist = LOGO_W / (small ? 0.78 : 0.4) / visibleAt1;
    return { baseZ, endZ: logoZ + logoDist };
  }, [size, cam.fov, logoZ]);

  useEffect(() => {
    if (reduced || !window.matchMedia('(pointer: fine)').matches) return;
    const onMove = (e: PointerEvent) => {
      motion.current.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      motion.current.ty = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reduced]);

  useFrame((state, delta) => {
    const m = motion.current;
    const dt = Math.min(delta, 0.05) * 60;
    const k = reduced ? 1 : 1 - Math.pow(1 - 0.08, dt);
    const kp = 1 - Math.pow(1 - 0.05, dt);
    m.eased += (signal.progress - m.eased) * k;
    m.px += (m.tx - m.px) * kp;
    m.py += (m.ty - m.py) * kp;

    const e = m.eased;
    const settle = 1 - smooth(0.7, 1, e); // pointer sway and roll calm down as we reach the logo
    const z = THREE.MathUtils.lerp(path.baseZ, path.endZ, e);
    cam.position.set(m.px * 0.6 * settle, m.py * 0.35 * settle, z);
    cam.lookAt(m.px * 0.15 * settle, m.py * 0.1 * settle, z - 10);
    cam.rotation.z += Math.sin(e * Math.PI) * 0.12;

    const t = reduced ? 0 : state.clock.elapsedTime;
    layout.frames.forEach((f, i) => {
      const mesh = meshes.current[i];
      if (!mesh) return;
      mesh.rotation.x = f.base[0] + Math.sin(t * 0.35 + f.phase) * 0.035;
      mesh.rotation.y = f.base[1] + Math.cos(t * 0.3 + f.phase) * 0.05 + m.px * 0.04;
      mesh.rotation.z = f.base[2];
    });
    scene.environmentRotation.y = t * 0.05 + m.px * 0.35;
    if (dustRef.current) dustRef.current.rotation.z = t * 0.01;
  });

  return (
    <>
      {layout.frames.map((f, i) => (
        <mesh
          key={i}
          ref={(el) => {
            meshes.current[i] = el;
          }}
          geometry={geo}
          material={material}
          position={f.pos as unknown as THREE.Vector3Tuple}
          scale={f.scale}
          rotation={f.base as unknown as THREE.Vector3Tuple}
        />
      ))}
      <points ref={dustRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[layout.dust, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#8c8b87" size={0.022} transparent opacity={0.7} depthWrite={false} />
      </points>
      <Suspense fallback={null}>
        <Logo z={logoZ} motion={motion} />
      </Suspense>
    </>
  );
}

/** Neutral studio light — white rectangles and a ring, nothing tinted (MOTION.md: no colour, even in 3D). */
function StudioLight() {
  return (
    <Environment frames={1} resolution={256} environmentIntensity={1.1}>
      <Lightformer form="rect" intensity={3} scale={[14, 1.2, 1]} position={[0, 5, -4]} rotation-x={Math.PI / 2} />
      <Lightformer form="rect" intensity={1.6} scale={[1.2, 12, 1]} position={[-7, 0, -2]} rotation-y={Math.PI / 2} />
      <Lightformer form="rect" intensity={1.6} scale={[1.2, 12, 1]} position={[7, 0, -2]} rotation-y={-Math.PI / 2} />
      <Lightformer form="rect" intensity={0.8} scale={[14, 1, 1]} position={[0, -5, -4]} rotation-x={-Math.PI / 2} />
      <Lightformer form="ring" intensity={2.2} scale={3.5} position={[0, 0, 9]} />
      <Lightformer form="rect" intensity={0.6} scale={[20, 10, 1]} position={[0, 0, -20]} />
    </Environment>
  );
}

export default function HeroCanvas({
  signal,
  active,
  reduced,
  onReady,
}: {
  signal: HeroSignal;
  active: boolean;
  reduced: boolean;
  onReady: () => void;
}) {
  const small = window.innerWidth < 900;
  return (
    <Canvas
      className="hero__canvas"
      dpr={[1, small ? 1.5 : 1.75]}
      gl={{ antialias: true, powerPreference: 'high-performance', alpha: false }}
      camera={{ fov: 34, near: 0.1, far: 160, position: [0, 0, 9] }}
      frameloop={reduced ? 'demand' : active ? 'always' : 'never'}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 0.95;
        onReady();
      }}
      aria-hidden="true"
    >
      <color attach="background" args={['#0a0a0a']} />
      <fog attach="fog" args={['#0a0a0a', 10, 46]} />
      <StudioLight />
      <Corridor signal={signal} count={small ? 8 : 11} reduced={reduced} />
    </Canvas>
  );
}
