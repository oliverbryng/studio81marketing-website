import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { StudioEnvironment } from '../studio';
import {
  billboardTexture,
  browserTexture,
  labelTexture,
  loadFonts,
  packTexture,
  phoneTexture,
  posterTexture,
  shadowTexture,
} from './textures';

/*
 * "From product to everywhere" — what Studio81 does, as one continuous camera move.
 * A product alone on a plinth → it gets a label and a pack (design) → posters and a
 * billboard rise (advertising) → a product page and a social post fly in (websites) →
 * the camera pulls back as lit ads rise everywhere and the product grows (bigger).
 *
 *   signal.p 0 → 1   scrubbed by the pinned section
 */

export type StorySignal = { p: number };

const FLOOR = -0.5;
const smooth = (a: number, b: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Camera: [position, target] per chapter.
const KEYS: [THREE.Vector3, THREE.Vector3][] = [
  [new THREE.Vector3(-0.5, 1.25, 5.1), new THREE.Vector3(-0.85, 0.82, 0)],
  [new THREE.Vector3(0.9, 1.4, 5.0), new THREE.Vector3(-0.5, 0.78, 0)],
  [new THREE.Vector3(-1.4, 2.0, 8.4), new THREE.Vector3(-0.2, 1.05, -1)],
  [new THREE.Vector3(1.1, 1.6, 7.6), new THREE.Vector3(0, 1.0, 0.2)],
  [new THREE.Vector3(0, 4.6, 16.5), new THREE.Vector3(0, 2.1, -3)],
];

function bottleGeometry() {
  const pts = [
    [0, 0], [0.36, 0], [0.415, 0.035], [0.43, 0.11], [0.43, 1.0], [0.415, 1.1],
    [0.36, 1.19], [0.24, 1.27], [0.165, 1.31], [0.16, 1.34], [0.16, 1.42],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pts, 96);
  g.computeVertexNormals();
  return g;
}

type Assets = Awaited<ReturnType<typeof makeAssets>>;

async function makeAssets() {
  await loadFonts();
  return {
    label: labelTexture(),
    pack: packTexture(),
    poster: posterTexture(),
    billboard: billboardTexture(),
    browser: browserTexture(),
    phone: phoneTexture(),
    shadow: shadowTexture(),
  };
}

function Shadow({ map, x = 0, z = 0, w, d, opacity = 1 }: { map: THREE.Texture; x?: number; z?: number; w: number; d: number; opacity?: number }) {
  return (
    <mesh position={[x, FLOOR + 0.002, z]} rotation={[-Math.PI / 2, 0, 0]} scale={[w, d, 1]} renderOrder={1}>
      <planeGeometry />
      <meshBasicMaterial map={map} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** A lit screen/print in a dark frame. */
function Panel({
  map,
  w,
  h,
  depth = 0.06,
  radius = 0.03,
  frame = '#141414',
  glow = 0.92,
}: {
  map: THREE.Texture;
  w: number;
  h: number;
  depth?: number;
  radius?: number;
  frame?: string;
  glow?: number;
}) {
  const geo = useMemo(() => new RoundedBoxGeometry(w + 0.1, h + 0.1, depth, 4, radius), [w, h, depth, radius]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <group>
      <mesh geometry={geo}>
        <meshStandardMaterial color={frame} roughness={0.35} metalness={0.6} />
      </mesh>
      <mesh position={[0, 0, depth / 2 + 0.002]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={map} color={new THREE.Color(glow, glow, glow)} toneMapped={false} />
      </mesh>
    </group>
  );
}

const CITY = 34;

function Scene({ assets, signal, reduced, onFirstFrame }: { assets: Assets; signal: StorySignal; reduced: boolean; onFirstFrame: () => void }) {
  const { camera, size, scene } = useThree();
  const hero = useRef<THREE.Group>(null);
  const bottle = useRef<THREE.Group>(null);
  const label = useRef<THREE.MeshPhysicalMaterial>(null);
  const pack = useRef<THREE.Group>(null);
  const poster = useRef<THREE.Group>(null);
  const billboard = useRef<THREE.Group>(null);
  const browser = useRef<THREE.Group>(null);
  const phone = useRef<THREE.Group>(null);
  const city = useRef<THREE.InstancedMesh>(null);
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const look = useRef(new THREE.Vector3());
  const first = useRef(false);

  const bottleGeo = useMemo(bottleGeometry, []);
  useEffect(() => () => bottleGeo.dispose(), [bottleGeo]);

  useEffect(() => {
    scene.environmentIntensity = 0.85;
    scene.fog = new THREE.Fog('#0a0a0a', 12, 34);
    return () => {
      scene.fog = null;
    };
  }, [scene]);

  // Lit ad panels for the "everywhere" finale: seeded positions behind the set.
  const cityData = useMemo(() => {
    let s = 81;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    return Array.from({ length: CITY }, (_, i) => {
      const scale = 0.9 + r() * 1.7;
      const x = (r() - 0.5) * 22;
      const z = -5.5 - r() * 10;
      return { x, z, scale, lift: r() * 2.6, rot: -x * 0.025 + (r() - 0.5) * 0.2, delay: (x + 11) / 22 * 0.5 + r() * 0.2, i };
    });
  }, []);

  useEffect(() => {
    if (reduced || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const p = pointer.current;
    const move = (e: PointerEvent) => {
      p.tx = (e.clientX / window.innerWidth) * 2 - 1;
      p.ty = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [reduced]);

  const m4 = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const e = useMemo(() => new THREE.Euler(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const sc = useMemo(() => new THREE.Vector3(), []);
  const camPos = useMemo(() => new THREE.Vector3(), []);
  const camTgt = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const p = reduced ? 0.7 : signal.p;
    const t = reduced ? 0 : state.clock.elapsedTime;
    const ptr = pointer.current;
    const k = 1 - Math.pow(0.9, Math.min(delta, 0.05) * 60);
    ptr.x += (ptr.tx - ptr.x) * k * 0.5;
    ptr.y += (ptr.ty - ptr.y) * k * 0.5;

    // Camera between chapter keys; portrait screens stand further back.
    const seg = Math.min(KEYS.length - 1.0001, p * (KEYS.length - 1));
    const i = Math.floor(seg);
    const f = ease(seg - i);
    camPos.lerpVectors(KEYS[i][0], KEYS[i + 1][0], f);
    camTgt.lerpVectors(KEYS[i][1], KEYS[i + 1][1], f);
    const aspect = size.width / size.height;
    if (aspect < 1.2) {
      const push = THREE.MathUtils.clamp(Math.sqrt(1.2 / aspect) * 1.1, 1, 1.75);
      camPos.sub(camTgt).multiplyScalar(push).add(camTgt);
    }
    camPos.x += ptr.x * 0.35;
    camPos.y += ptr.y * 0.2;
    camera.position.lerp(camPos, reduced ? 1 : k * 0.9);
    look.current.lerp(camTgt, reduced ? 1 : k * 0.9);
    camera.lookAt(look.current);

    // Product: turns slowly; grows in the finale.
    const grow = smooth(0.82, 1, p);
    if (hero.current) hero.current.scale.setScalar(1 + grow * 0.85);
    if (bottle.current) bottle.current.rotation.y = t * 0.22 + p * Math.PI * 1.5;

    // Design: label + pack.
    const design = smooth(0.1, 0.27, p);
    if (label.current) label.current.opacity = design;
    if (pack.current) {
      const a = smooth(0.14, 0.3, p);
      pack.current.position.set(0.62, THREE.MathUtils.lerp(-1.4, 0.45, ease(a)), 0.12);
      pack.current.rotation.set(0, -0.5 + (1 - a) * 1.2 + Math.sin(t * 0.4) * 0.03, 0);
      pack.current.visible = a > 0.001;
    }

    // Advertising: poster + billboard rise out of the floor.
    const ads = smooth(0.33, 0.52, p);
    const spread = 1 + grow * 0.6;
    if (poster.current) {
      poster.current.position.set(-2.7 * spread, THREE.MathUtils.lerp(-2.6, 0.67, ease(ads)), -1.6);
      poster.current.rotation.set(0, 0.38, 0);
      poster.current.visible = ads > 0.001;
    }
    if (billboard.current) {
      const a = smooth(0.38, 0.56, p);
      billboard.current.position.set(2.6 * spread, THREE.MathUtils.lerp(-3.5, 1.95, ease(a)), -3.4);
      billboard.current.rotation.set(0, -0.3, 0);
      billboard.current.visible = a > 0.001;
    }

    // Websites: a product page and a social post fly in from the sides.
    const web = smooth(0.55, 0.72, p);
    if (browser.current) {
      const a = ease(web);
      browser.current.position.set(THREE.MathUtils.lerp(-7, -2.25, a) * spread, 1.25 + Math.sin(t * 0.7) * 0.04, 0.9);
      browser.current.rotation.set(-0.04, 0.42 + (1 - a) * 0.6, 0);
      browser.current.visible = web > 0.001;
    }
    if (phone.current) {
      const a = ease(smooth(0.6, 0.76, p));
      phone.current.position.set(THREE.MathUtils.lerp(7, 1.95, a) * spread, 0.95 + Math.sin(t * 0.8 + 1) * 0.05, 1.15);
      phone.current.rotation.set(0.05, -0.42 - (1 - a) * 0.6, -0.04);
      phone.current.visible = a > 0.001;
    }

    // Bigger: lit ads rise everywhere behind the set.
    const c = city.current;
    if (c) {
      const fin = smooth(0.74, 1, p);
      c.visible = fin > 0.001;
      if (c.visible) {
        for (const d of cityData) {
          const a = ease(Math.min(1, Math.max(0, (fin - d.delay) / 0.45)));
          const h = 1.44 * d.scale;
          v.set(d.x * (0.8 + 0.2 * a), FLOOR + h / 2 + d.lift * a - (1 - a) * (h + 3), d.z);
          e.set(0, d.rot, 0);
          q.setFromEuler(e);
          sc.set(d.scale, d.scale, 1);
          m4.compose(v, q, sc);
          c.setMatrixAt(d.i, m4);
        }
        c.instanceMatrix.needsUpdate = true;
      }
    }

    if (!first.current) {
      first.current = true;
      onFirstFrame();
    }
  });

  return (
    <>
      <StudioEnvironment />
      <spotLight position={[2.5, 6, 4]} angle={0.42} penumbra={1} intensity={55} distance={30} decay={2} />
      <spotLight position={[-4, 3, -2]} angle={0.6} penumbra={1} intensity={20} distance={20} decay={2} />

      {/* floor */}
      <mesh position={[0, FLOOR, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[60, 64]} />
        <meshStandardMaterial color="#0f0f0f" roughness={0.78} metalness={0.15} />
      </mesh>
      <Shadow map={assets.shadow} w={4.2} d={4.2} />

      {/* plinth + product (+ pack) */}
      <group ref={hero}>
        <mesh position={[0, -0.25, 0]}>
          <cylinderGeometry args={[1.22, 1.28, 0.5, 96]} />
          <meshStandardMaterial color="#d6d5d0" roughness={0.55} />
        </mesh>
        <group ref={bottle} position={[-0.22, 0, 0]}>
          <mesh geometry={bottleGeo}>
            <meshPhysicalMaterial color="#ecebe7" roughness={0.32} clearcoat={0.7} clearcoatRoughness={0.15} />
          </mesh>
          <mesh position={[0, 0.56, 0]}>
            <cylinderGeometry args={[0.4335, 0.4335, 0.5, 96, 1, true]} />
            <meshPhysicalMaterial ref={label} map={assets.label} transparent opacity={0} roughness={0.4} clearcoat={0.5} />
          </mesh>
          <mesh position={[0, 1.6, 0]}>
            <cylinderGeometry args={[0.19, 0.19, 0.36, 64]} />
            <meshPhysicalMaterial color="#0b0b0b" roughness={0.18} clearcoat={1} />
          </mesh>
        </group>
        <group ref={pack} visible={false}>
          <mesh>
            <boxGeometry args={[0.6, 0.9, 0.28]} />
            {[0, 1, 2, 3, 5].map((n) => (
              <meshStandardMaterial key={n} attach={`material-${n}`} color="#111" roughness={0.5} />
            ))}
            <meshStandardMaterial attach="material-4" map={assets.pack} roughness={0.45} />
          </mesh>
        </group>
      </group>

      {/* advertising */}
      <group ref={poster} visible={false}>
        <Panel map={assets.poster} w={1.5} h={2.16} />
      </group>
      <Shadow map={assets.shadow} x={-2.7} z={-1.6} w={2.2} d={0.8} opacity={0.8} />
      <group ref={billboard} visible={false}>
        <Panel map={assets.billboard} w={4} h={1.6} depth={0.1} glow={0.86} />
        {[-1.4, 1.4].map((x) => (
          <mesh key={x} position={[x, -1.6, -0.06]}>
            <boxGeometry args={[0.08, 1.7, 0.08]} />
            <meshStandardMaterial color="#1a1a1a" roughness={0.4} metalness={0.6} />
          </mesh>
        ))}
      </group>

      {/* websites */}
      <group ref={browser} visible={false}>
        <Panel map={assets.browser} w={2.4} h={1.543} radius={0.04} frame="#1c1c1c" glow={0.9} />
      </group>
      <group ref={phone} visible={false}>
        <Panel map={assets.phone} w={0.6} h={1.26} depth={0.07} radius={0.06} frame="#0a0a0a" glow={0.95} />
      </group>

      {/* everywhere */}
      <instancedMesh ref={city} args={[undefined, undefined, CITY]} visible={false} frustumCulled={false}>
        <planeGeometry args={[1, 1.44]} />
        <meshBasicMaterial map={assets.poster} color="#d6d6d6" toneMapped={false} />
      </instancedMesh>
    </>
  );
}

function RedrawOnShow({ active }: { active: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  // Still frame (reduced motion): redraw when it comes into view and once things have settled.
  useEffect(() => {
    if (!active) return;
    invalidate();
    const ids = [250, 900, 2200].map((ms) => window.setTimeout(() => invalidate(), ms));
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [active, invalidate]);
  useEffect(() => {
    const on = () => document.visibilityState === 'visible' && invalidate();
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, [invalidate]);
  return null;
}

export default function StoryCanvas({
  signal,
  active,
  reduced,
  onReady,
}: {
  signal: StorySignal;
  active: boolean;
  reduced: boolean;
  onReady: () => void;
}) {
  const [assets, setAssets] = useState<Assets | null>(null);
  const [drawn, setDrawn] = useState(false);
  const [settled, setSettled] = useState(false);
  const small = window.innerWidth < 760;

  useEffect(() => {
    let alive = true;
    makeAssets().then((a) => alive && setAssets(a));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!assets) return;
    return () => Object.values(assets).forEach((t) => t.dispose());
  }, [assets]);

  useEffect(() => {
    if (!drawn || !reduced) return;
    const t = window.setTimeout(() => setSettled(true), 1200);
    return () => window.clearTimeout(t);
  }, [drawn, reduced]);

  if (!assets) return null;
  return (
    <Canvas
      dpr={[1, Math.min(small ? 1.5 : 1.75, window.devicePixelRatio || 1)]}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: reduced }}
      camera={{ fov: 34, near: 0.1, far: 80, position: [-0.5, 1.25, 5.1] }}
      frameloop={reduced ? (settled ? 'demand' : 'always') : active ? 'always' : 'never'}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1;
      }}
      aria-hidden="true"
    >
      <color attach="background" args={['#0a0a0a']} />
      <Scene
        assets={assets}
        signal={signal}
        reduced={reduced}
        onFirstFrame={() => {
          setDrawn(true);
          onReady();
        }}
      />
      {reduced && <RedrawOnShow active={active} />}
    </Canvas>
  );
}
