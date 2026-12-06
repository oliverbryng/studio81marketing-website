import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { textGeometry } from '../three/glass/textGeometry';
import {
  bladeGeometry,
  concreteTexture,
  flowerMaterial,
  grassMaterial,
  scatterFlowers,
  scatterGrass,
  skyMaterial,
  windUniforms,
} from './nature';

/*
 * A piece of the hero's world for the FAQ: a floating block of the same concrete with a tuft of
 * the meadow growing on top and a polished bronze "81" set into its face. It breathes up and down,
 * turns a little with the pointer, and its soft shadow follows it.
 */

const TOP = 0.62;

function useEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const env = new THREE.Scene();
    env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMaterial()));
    // a warm window light for the bronze to catch
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.2, 3.2) }));
    panel.position.set(-14, 9, 12);
    panel.lookAt(0, 0, 0);
    env.add(panel);
    const pmrem = new THREE.PMREMGenerator(gl);
    const rt = pmrem.fromScene(env, 0.03);
    scene.environment = rt.texture;
    scene.environmentIntensity = 0.7;
    return () => {
      scene.environment = null;
      rt.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
}

function shadowTexture() {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grd.addColorStop(0, 'rgba(60,44,30,0.55)');
  grd.addColorStop(0.45, 'rgba(60,44,30,0.22)');
  grd.addColorStop(1, 'rgba(60,44,30,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, s, s);
  return new THREE.CanvasTexture(c);
}

function Block({ small, reduced }: { small: boolean; reduced: boolean }) {
  useEnvironment();
  const group = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const time = useMemo(() => ({ value: 0 }), []);
  const uniforms = useMemo(() => windUniforms(time, TOP, 0.55), [time]);
  const [digits, setDigits] = useState<THREE.BufferGeometry | null>(null);

  const stone = useMemo(() => {
    const g = new RoundedBoxGeometry(2.3, 1.24, 1.5, 6, 0.16);
    // chip the edges a little so it reads as cast stone, not a CAD box
    const p = g.attributes.position as THREE.BufferAttribute;
    const n = g.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const k = Math.sin(x * 7.1 + y * 3.3) * Math.cos(z * 6.7 - x * 2.1) * 0.012 + Math.sin(x * 17 + z * 13) * 0.004;
      p.setXYZ(i, x + n.getX(i) * k, y + n.getY(i) * k, z + n.getZ(i) * k);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  const mats = useMemo(() => {
    const tex = concreteTexture({ base: '#e1dbd2', size: 1024 });
    return {
      stone: new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 0.6, roughness: 0.82, color: '#f1ebe2' }),
      bronze: new THREE.MeshStandardMaterial({ color: '#c7a26b', metalness: 1, roughness: 0.22, envMapIntensity: 1.4 }),
      grass: grassMaterial(uniforms),
      flowers: flowerMaterial(uniforms),
      shadow: new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }),
    };
  }, [uniforms]);

  const blade = useMemo(() => bladeGeometry(4, 0.035), []);
  const flowerGeo = useMemo(() => new THREE.IcosahedronGeometry(1, 1), []);
  const grassCount = small ? 1600 : 3200;
  const flowerCount = small ? 20 : 40;
  const grassRef = useRef<THREE.InstancedMesh>(null);
  const flowerRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    let alive = true;
    textGeometry('81', { italic: true, weight: 420, depth: 0.16, bevel: 0.02 }).then((g) => alive && setDigits(g));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    // the tuft: thicker in the middle, thinning toward the edges, a few strands spilling over
    const place = (): [number, number] | null => {
      const x = (Math.random() - 0.5) * 2.1;
      const z = (Math.random() - 0.5) * 1.34;
      const edge = Math.max(Math.abs(x) / 1.05, Math.abs(z) / 0.67);
      return Math.random() < 1.15 - edge ? [x, z] : null;
    };
    const height = (x: number, z: number) => (0.16 + Math.random() * 0.26) * (1 - Math.max(Math.abs(x) / 1.4, Math.abs(z) / 0.9) * 0.55);
    if (grassRef.current) scatterGrass(grassRef.current, { count: grassCount, place, height, ground: TOP });
    if (flowerRef.current) scatterFlowers(flowerRef.current, { count: flowerCount, place, height: (x, z) => height(x, z) + 0.08, ground: TOP });
  }, [grassCount, flowerCount]);

  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  useEffect(() => {
    if (reduced) return;
    const on = (e: PointerEvent) => {
      pointer.current.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', on, { passive: true });
    return () => window.removeEventListener('pointermove', on);
  }, [reduced]);

  useFrame((s, dt) => {
    const t = reduced ? 1.2 : s.clock.elapsedTime;
    time.value = t;
    const p = pointer.current;
    const k = 1 - Math.exp(-dt * 2.5);
    p.x += (p.tx - p.x) * k;
    p.y += (p.ty - p.y) * k;
    const g = group.current;
    if (!g) return;
    const lift = Math.sin(t * 0.9) * 0.08;
    g.position.y = 0.15 + lift;
    g.rotation.y = -0.42 + Math.sin(t * 0.25) * 0.14 + p.x * 0.22;
    g.rotation.x = 0.08 + p.y * 0.06;
    g.rotation.z = Math.sin(t * 0.6) * 0.012;
    const sh = shadow.current;
    if (sh) {
      const sc = 3.2 - lift * 2.4;
      sh.scale.set(sc, sc * 0.55, 1);
      (sh.material as THREE.MeshBasicMaterial).opacity = 0.9 - lift * 2;
    }
  });

  return (
    <>
      <group ref={group}>
        <mesh geometry={stone} material={mats.stone} castShadow receiveShadow />
        {digits && (
          <mesh
            geometry={digits}
            material={mats.bronze}
            position={[0, -0.04, 0.72]}
            scale={0.78}
            castShadow
          />
        )}
        <instancedMesh ref={grassRef} args={[blade, mats.grass, grassCount]} frustumCulled={false} receiveShadow />
        <instancedMesh ref={flowerRef} args={[flowerGeo, mats.flowers, flowerCount]} frustumCulled={false} />
      </group>
      <mesh ref={shadow} geometry={useMemo(() => new THREE.PlaneGeometry(1, 1), [])} material={mats.shadow} rotation-x={-Math.PI / 2} position={[0, -1.15, 0]} />
    </>
  );
}

function Lights() {
  const ref = useRef<THREE.DirectionalLight>(null);
  useEffect(() => {
    const l = ref.current;
    if (!l) return;
    const c = l.shadow.camera;
    c.left = c.bottom = -2.5;
    c.right = c.top = 2.5;
    c.near = 1;
    c.far = 20;
    c.updateProjectionMatrix();
  }, []);
  return (
    <>
      <hemisphereLight args={['#e8eef1', '#b49f84', 0.5]} />
      <directionalLight
        ref={ref}
        position={[-5, 7, 5]}
        intensity={3.6}
        color="#ffd7a8"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
    </>
  );
}

function Ready({ onReady }: { onReady?: () => void }) {
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    done.current = true;
    requestAnimationFrame(() => onReady?.());
  });
  return null;
}

type Props = { active: boolean; reduced: boolean; onReady?: () => void };

export default function Monolith({ active, reduced, onReady }: Props) {
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  return (
    <Canvas
      shadows={{ type: THREE.PCFSoftShadowMap }}
      dpr={[1, Math.min(2, window.devicePixelRatio || 1)]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: reduced }}
      camera={{ fov: 30, near: 0.1, far: 50, position: [0, 0.9, 7.4] }}
      frameloop={reduced ? 'demand' : active ? 'always' : 'never'}
      onCreated={({ gl, camera }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        camera.lookAt(0, 0.05, 0);
      }}
    >
      <Lights />
      <Block small={small} reduced={reduced} />
      <Ready onReady={onReady} />
    </Canvas>
  );
}
