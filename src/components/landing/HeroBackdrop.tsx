import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

/*
 * The hero "photograph", rendered live: a concrete colonnade at golden hour.
 * Low sun from behind, long pillar shadows running toward the viewer, warm haze,
 * and a strip of grass in the foreground that moves in the wind.
 * The camera drifts very slowly and leans with the pointer.
 */

export type BackdropSignal = { intro: number };

// low sun from the front-left: lit concrete faces, long shadows raking across the floor
const SUN = new THREE.Vector3(-14, 7.5, 9);
const PILLAR_STEP = 2.7;

/* ---------------- textures ---------------- */

function concreteTexture(seams: boolean) {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d')!;
  g.fillStyle = '#dcd8d1';
  g.fillRect(0, 0, s, s);
  // soft cloudy variation: a few octaves of upscaled noise
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  [8, 16, 40].forEach((n, o) => {
    const t = document.createElement('canvas');
    t.width = t.height = n;
    const tg = t.getContext('2d')!;
    const d = tg.createImageData(n, n);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = Math.random() * 255;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 255;
    }
    tg.putImageData(d, 0, 0);
    g.globalAlpha = [0.14, 0.09, 0.05][o];
    g.globalCompositeOperation = 'overlay';
    g.drawImage(t, 0, 0, s, s);
  });
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  // fine grain
  const img = g.getImageData(0, 0, s, s);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 16;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
  if (seams) {
    g.strokeStyle = 'rgba(60,50,40,0.35)';
    g.lineWidth = 2;
    g.strokeRect(1, 1, s - 2, s - 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function glowTexture() {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grd.addColorStop(0, 'rgba(255,236,205,1)');
  grd.addColorStop(0.12, 'rgba(255,220,170,0.55)');
  grd.addColorStop(0.4, 'rgba(255,200,140,0.12)');
  grd.addColorStop(1, 'rgba(255,190,130,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ---------------- architecture ---------------- */

function Colonnade() {
  const wall = useMemo(() => {
    const t = concreteTexture(false);
    t.repeat.set(1, 8); // keep the grain square on the tall faces
    return t;
  }, []);
  const floor = useMemo(() => {
    const t = concreteTexture(true);
    t.repeat.set(24, 24);
    return t;
  }, []);
  const slab = useMemo(() => {
    const t = concreteTexture(false);
    t.repeat.set(12, 2);
    return t;
  }, []);

  const pillars = useMemo(() => {
    const out: [number, number][] = [];
    for (let x = -18; x <= 18; x += PILLAR_STEP) {
      out.push([x, 0]);
      out.push([x, 4.2]);
    }
    return out;
  }, []);

  const inst = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const m = inst.current;
    if (!m) return;
    const o = new THREE.Object3D();
    pillars.forEach(([x, z], i) => {
      o.position.set(x, 3.4, z);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [pillars]);

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial map={floor} bumpMap={floor} bumpScale={0.3} roughness={0.92} color="#e6dfd5" />
      </mesh>
      <instancedMesh ref={inst} args={[undefined, undefined, pillars.length]} castShadow receiveShadow>
        <boxGeometry args={[0.72, 6.8, 0.72]} />
        <meshStandardMaterial map={wall} bumpMap={wall} bumpScale={0.25} roughness={0.95} color="#f1ece4" />
      </instancedMesh>
      {/* roof slab */}
      <mesh position={[0, 7.1, 2.1]} castShadow receiveShadow>
        <boxGeometry args={[40, 0.6, 6]} />
        <meshStandardMaterial map={slab} bumpMap={slab} bumpScale={0.25} roughness={0.95} color="#ebe5dc" />
      </mesh>
      {/* low plinth wall behind the colonnade, to catch light */}
      <mesh position={[0, 0.35, -2.2]} castShadow receiveShadow>
        <boxGeometry args={[40, 0.7, 0.5]} />
        <meshStandardMaterial map={slab} roughness={0.95} color="#d6cdc0" />
      </mesh>
    </group>
  );
}

/* ---------------- grass ---------------- */

function Grass({ count }: { count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.05, 1, 1, 4);
    g.translate(0, 0.5, 0);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      p.setX(i, p.getX(i) * (1 - y * 0.92));
      p.setZ(i, y * y * 0.18); // a little curl
    }
    g.computeVertexNormals();
    return g;
  }, []);

  const material = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.75, side: THREE.DoubleSide });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uniforms.uTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vec3 root = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]);
           float sway = sin(uTime * 1.3 + root.x * 0.55 + root.z * 0.8) * 0.6 + sin(uTime * 2.7 + root.x * 1.7) * 0.25;
           float bend = position.y * position.y;
           transformed.x += sway * 0.16 * bend;
           transformed.z += sway * 0.05 * bend;`,
        );
    };
    return m;
  }, [uniforms]);

  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    const dark = new THREE.Color('#4d5130');
    const mid = new THREE.Color('#7d7a42');
    const dry = new THREE.Color('#b9a46a');
    for (let i = 0; i < count; i++) {
      // a band in front of the colonnade, thicker toward the camera, with ragged edges
      const x = (Math.random() - 0.5) * 30;
      const z = 6.4 + Math.pow(Math.random(), 0.6) * 9 + Math.sin(x * 0.8) * 0.5;
      const h = 0.25 + Math.random() * 0.45 + (z - 6) * 0.04;
      o.position.set(x, 0, z);
      o.rotation.set(0, Math.random() * Math.PI, (Math.random() - 0.5) * 0.35);
      o.scale.set(1 + Math.random(), h, 1);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      const r = Math.random();
      col.copy(dark).lerp(r < 0.75 ? mid : dry, Math.random());
      m.setColorAt(i, col);
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [count]);

  useFrame((s) => {
    uniforms.uTime.value = s.clock.elapsedTime;
  });

  return <instancedMesh ref={mesh} args={[geometry, material, count]} receiveShadow frustumCulled={false} />;
}

/* ---------------- light ---------------- */

function Sun() {
  const light = useRef<THREE.DirectionalLight>(null);
  const glow = useMemo(glowTexture, []);
  useEffect(() => {
    const l = light.current;
    if (!l) return;
    l.target.position.set(0, 0, 1);
    l.target.updateMatrixWorld();
    const cam = l.shadow.camera;
    cam.left = -20;
    cam.right = 20;
    cam.top = 14;
    cam.bottom = -14;
    cam.near = 1;
    cam.far = 50;
    cam.updateProjectionMatrix();
  }, []);
  // a warm glow low in the sky behind the colonnade (bounce light / haze)
  const glowPos = new THREE.Vector3(-10, 4, -34);
  return (
    <>
      <hemisphereLight args={['#dfe6ea', '#b8a693', 1.6]} />
      <directionalLight
        ref={light}
        position={SUN.toArray()}
        color="#ffdcb0"
        intensity={4.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      {/* the sun itself, low behind the colonnade */}
      <sprite position={glowPos.toArray()} scale={[46, 46, 1]}>
        <spriteMaterial map={glow} blending={THREE.AdditiveBlending} depthWrite={false} transparent fog={false} />
      </sprite>
    </>
  );
}

/* ---------------- sky ---------------- */

function Sky() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTop: { value: new THREE.Color('#aebfc8') },
          uMid: { value: new THREE.Color('#e9e2d6') },
          uLow: { value: new THREE.Color('#f6dfc0') },
        },
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader:
          'uniform vec3 uTop, uMid, uLow; varying vec3 vP; void main(){ float h = vP.y; vec3 c = mix(uLow, uMid, smoothstep(-0.02, 0.12, h)); c = mix(c, uTop, smoothstep(0.12, 0.6, h)); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}',
      }),
    [],
  );
  return (
    <mesh material={mat} renderOrder={-1}>
      <sphereGeometry args={[100, 32, 16]} />
    </mesh>
  );
}

/* ---------------- camera ---------------- */

function Rig({ signal, reduced }: { signal: BackdropSignal; reduced: boolean }) {
  const { camera, size } = useThree();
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

  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame((s, dt) => {
    const p = pointer.current;
    const k = 1 - Math.exp(-dt * 2.2);
    p.x += (p.tx - p.x) * k;
    p.y += (p.ty - p.y) * k;
    const t = reduced ? 0 : s.clock.elapsedTime;
    const intro = signal.intro;
    const portrait = size.height > size.width;
    const drift = Math.sin(t * 0.06) * 0.9;
    const back = (1 - intro) * 2.2;
    camera.position.set(5.2 + drift + p.x * 0.6, 1.5 + p.y * -0.12 + (1 - intro) * 0.5, (portrait ? 19 : 15.5) + back);
    target.set(-1.6 + drift * 0.6 + p.x * 0.25, 3.1 + p.y * 0.08, 1);
    camera.lookAt(target);
  });
  return null;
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

function RedrawOnShow() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const ids = [200, 800, 2000].map((ms) => window.setTimeout(() => invalidate(), ms));
    const on = () => document.visibilityState === 'visible' && invalidate();
    document.addEventListener('visibilitychange', on);
    window.addEventListener('pageshow', on);
    return () => {
      ids.forEach((id) => window.clearTimeout(id));
      document.removeEventListener('visibilitychange', on);
      window.removeEventListener('pageshow', on);
    };
  }, [invalidate]);
  return null;
}

type Props = { signal: BackdropSignal; active: boolean; reduced: boolean; onReady?: () => void };

export default function HeroBackdrop({ signal, active, reduced, onReady }: Props) {
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  return (
    <Canvas
      shadows={{ type: THREE.PCFSoftShadowMap }}
      dpr={[1, Math.min(small ? 1.5 : 1.6, window.devicePixelRatio || 1)]}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: reduced }}
      camera={{ fov: 38, near: 0.1, far: 220, position: [5.2, 1.6, 17] }}
      frameloop={reduced ? 'demand' : active ? 'always' : 'never'}
      onCreated={({ gl, scene }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.0;
        scene.background = new THREE.Color('#e9e2d6');
        scene.fog = new THREE.Fog('#ece2d4', 20, 80);
      }}
    >
      <Sky />
      <Sun />
      <Colonnade />
      <Grass count={small ? 7000 : 16000} />
      <Rig signal={signal} reduced={reduced} />
      <Ready onReady={onReady} />
      {reduced && <RedrawOnShow />}
    </Canvas>
  );
}
