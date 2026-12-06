import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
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
import { BOTTLE_CENTER, buildProduct, buildScreens, PLINTH_W, rise, riseField, type Product, type Screens } from './product';
import { loadFonts } from './screens';
import { setShot, type ShotName } from './shots';

/*
 * The hero, rendered live: a frosted glass bottle with a gold cap on a polished concrete plinth,
 * standing in a golden meadow behind a still reflecting pool, hills in the haze.
 *
 * It tells a four-step story as the page scrolls (signal.p, 0 → 1):
 *   1 Design      the camera moves in, the label is drawn on
 *   2 Advertising thin glass screens with ad posters rise out of the grass
 *   3 Web/social  a web page and a phone with a post rise up
 *   4 Growth      the camera pulls back, a field of screens lights up, the sun sets in gold,
 *                 and the product glows brightest
 *
 * Rendering: VSM sun shadows (re-rendered only when something moves), sky image-based light,
 * a planar reflection for the pool, real transmission for the glass, then our own post pass:
 * depth of field from the depth buffer, bloom, warm grade, vignette and grain.
 * Quality scales with the device and drops itself if frames run slow.
 */

export type BackdropSignal = { intro: number; p: number };

type Quality = {
  tier: 'high' | 'low';
  dpr: number;
  msaa: number;
  front: number;
  mid: number;
  back: number;
  flowers: number;
  field: number;
  shadow: number;
  reflect: number;
  transmission: number;
  bloom: boolean;
  taps: number;
};

function pickQuality(): Quality {
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const cores = navigator.hardwareConcurrency || 8;
  const low = small || cores <= 4;
  return low
    ? { tier: 'low', dpr: 1.25, msaa: 0, front: 9000, mid: 9000, back: 4000, flowers: 200, field: 14, shadow: 2048, reflect: 0.3, transmission: 0.35, bloom: false, taps: 12 }
    : { tier: 'high', dpr: 1.6, msaa: 2, front: 30000, mid: 24000, back: 13000, flowers: 560, field: 26, shadow: 4096, reflect: 0.4, transmission: 0.5, bloom: true, taps: 20 };
}

const POOL = { x: 6.6, z0: 1.6, z1: 5.9 };

/* ---------------- story state ---------------- */

const SUN_DAY = new THREE.Vector3(-13, 8.5, 10);
const SUN_SET = new THREE.Vector3(-0.36, 0.12, -0.93).multiplyScalar(24);
const SKY_DAY = { top: '#9fb6c4', mid: '#e6e2d9', low: '#f7dcb8', sun: new THREE.Vector3(-0.55, 0.16, -0.82).normalize() };
const SKY_SET = { top: '#8d8296', mid: '#f1b878', low: '#ff9a4e', sun: new THREE.Vector3(-0.36, 0.075, -0.93).normalize() };
const FOG_DAY = new THREE.Color('#e9e1d4');
const FOG_SET = new THREE.Color('#e7ad78');

type World = {
  product?: Product;
  screens?: Screens;
  sun?: THREE.DirectionalLight;
  hemi?: THREE.HemisphereLight;
  sky?: THREE.ShaderMaterial;
  bloom?: UnrealBloomPass;
  reflect?: (gl: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera) => void;
  /** smoothed story progress used by the camera and the scene */
  p: number;
  applied: number;
  portrait: boolean;
  shadowDirty: boolean;
};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const sstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const _c = new THREE.Color();

function applyStory(w: World, scene: THREE.Scene, p: number) {
  const seg = (i: number) => clamp01(p * 4 - i);
  const [s1, s2, s3, s4] = [0, 1, 2, 3].map(seg);
  const squeeze = w.portrait ? 0.6 : 1;
  const set = sstep(0, 1, s4);
  const glow = sstep(0.3, 1, s4);

  if (w.product) {
    w.product.reveal.value = sstep(0.08, 0.9, s1);
    w.product.glass.emissiveIntensity = glow * 0.3;
    w.product.proxy.emissiveIntensity = glow * 0.3;
    (w.product.halo.material as THREE.SpriteMaterial).opacity = glow * 0.22;
    w.product.glow.intensity = glow * 2.6;
  }
  if (w.screens) {
    const sc = w.screens;
    sc.ads.forEach((s, k) => rise(s, (s2 - 0.06 - k * 0.11) / 0.5, squeeze));
    sc.web.forEach((s, k) => rise(s, (s3 - 0.06 - k * 0.16) / 0.55, squeeze));
    riseField(sc.field, s4, squeeze);
    const lit = 0.95 + set * 0.15;
    [...sc.ads, ...sc.web].forEach((s) => (s.face.emissiveIntensity = lit));
    sc.field.face.forEach((m) => (m.emissiveIntensity = sstep(0.05, 0.7, s4) * 0.85));
  }
  if (w.sun) {
    w.sun.position.lerpVectors(SUN_DAY, SUN_SET, set);
    w.sun.color.set('#ffd29e').lerp(_c.set('#ff8a3c'), set);
    w.sun.intensity = 5.8 - set * 1.2;
  }
  if (w.hemi) {
    w.hemi.intensity = 0.45 - set * 0.17;
    w.hemi.color.set('#dde6ec').lerp(_c.set('#f2c79c'), set);
  }
  if (w.sky) {
    const u = w.sky.uniforms;
    u.uTop.value.set(SKY_DAY.top).lerp(_c.set(SKY_SET.top), set);
    u.uMid.value.set(SKY_DAY.mid).lerp(_c.set(SKY_SET.mid), set);
    u.uLow.value.set(SKY_DAY.low).lerp(_c.set(SKY_SET.low), set);
    u.uSun.value.lerpVectors(SKY_DAY.sun, SKY_SET.sun, set).normalize();
  }
  if (scene.fog) (scene.fog as THREE.Fog).color.copy(FOG_DAY).lerp(FOG_SET, set);
  scene.environmentIntensity = 0.42 - set * 0.16;
  if (w.bloom) {
    w.bloom.strength = 0.2 + glow * 0.25;
    w.bloom.threshold = 1.35 - glow * 0.2;
  }
  w.shadowDirty = true;
}

/* ---------------- camera path ---------------- */

type Key = { pos: [number, number, number]; target: [number, number, number] };
const KEYS: Key[] = [
  { pos: [0, 2.05, 9.6], target: [0, 1.3, 0] }, // the product, behind the headline
  { pos: [0.95, 1.65, 5.6], target: [0, 1.25, 0] }, // design: close, the label being drawn
  { pos: [-2.0, 2.45, 10.6], target: [0, 1.42, -1.2] }, // advertising: screens around it
  { pos: [1.5, 1.95, 8.9], target: [0, 1.3, 0] }, // web and social, in front
  { pos: [0, 2.9, 15.5], target: [0, 1.65, -3] }, // growth: pull back over the field
];

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
function cameraAt(p: number, portrait: boolean, pos: THREE.Vector3, target: THREE.Vector3) {
  const f = clamp01(p) * 4;
  const i = Math.min(3, Math.floor(f));
  const t = sstep(0, 0.9, f - i);
  pos.fromArray(KEYS[i].pos).lerp(_a.fromArray(KEYS[i + 1].pos), t);
  target.fromArray(KEYS[i].target).lerp(_b.fromArray(KEYS[i + 1].target), t);
  if (portrait) {
    // narrow screens: step back and keep the product centred
    pos.x *= 0.55;
    pos.z = pos.z * 1.38 + 1.2;
    pos.y += 0.1;
    target.x *= 0.5;
    target.y -= 0.45;
  }
}

/* ---------------- product + screens ---------------- */

function Story({ q, world }: { q: Quality; world: World }) {
  const [parts, setParts] = useState<{ product: Product; screens: Screens } | null>(null);
  useEffect(() => {
    let alive = true;
    let built: { product: Product; screens: Screens } | null = null;
    // the labels and screens are drawn with the site's fonts, so wait for them
    loadFonts().then(() => {
      if (!alive) return;
      built = { product: buildProduct(), screens: buildScreens(q.field) };
      world.product = built.product;
      world.screens = built.screens;
      world.applied = -1;
      setParts(built);
    });
    return () => {
      alive = false;
      world.product = undefined;
      world.screens = undefined;
      built?.product.dispose();
      built?.screens.dispose();
    };
  }, [q, world]);
  if (!parts) return null;
  return (
    <>
      <primitive object={parts.product.group} />
      <primitive object={parts.screens.group} />
    </>
  );
}

/* ---------------- ground + hills ---------------- */

function Land() {
  const mats = useMemo(
    () => ({
      ground: new THREE.MeshStandardMaterial({ color: '#6f6b45', roughness: 1 }),
      hills: new THREE.MeshStandardMaterial({ color: '#8c8c66', roughness: 1 }),
    }),
    [],
  );
  const hillGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(320, 90, 160, 30);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const far = THREE.MathUtils.smoothstep(-z, -10, 45);
      const h = (Math.sin(x * 0.035) * 0.5 + 0.5) * 7 + Math.sin(x * 0.11 + 1.3) * 1.6 + Math.sin(x * 0.27) * 0.5;
      p.setY(i, Math.max(0, h * far - 0.4));
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.001, 0]} material={mats.ground} receiveShadow>
        <planeGeometry args={[240, 240]} />
      </mesh>
      <mesh geometry={hillGeo} material={mats.hills} position={[0, 0, -62]} />
    </>
  );
}

/* ---------------- pool ---------------- */

const WaterShader = {
  name: 'S81Water',
  uniforms: {
    color: { value: new THREE.Color('#46503f') },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uTime: { value: 0 },
    uSun: { value: SUN_DAY.clone().normalize() },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec3 vWorld;
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vec4 w = modelMatrix * vec4(position, 1.0);
      vWorld = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec3 uSun;
    varying vec4 vUv;
    varying vec3 vWorld;
    float h(vec2 p) {
      return sin(p.x * 3.1 + uTime * 0.9) * 0.25 + sin(p.y * 4.3 - uTime * 0.7 + p.x * 0.6) * 0.2
           + sin((p.x + p.y) * 7.7 + uTime * 1.6) * 0.07 + sin((p.x - p.y * 1.3) * 12.0 - uTime * 2.1) * 0.035;
    }
    void main() {
      vec2 p = vWorld.xz;
      float e = 0.02;
      float dx = h(p + vec2(e, 0.0)) - h(p - vec2(e, 0.0));
      float dz = h(p + vec2(0.0, e)) - h(p - vec2(0.0, e));
      vec3 N = normalize(vec3(-dx * 0.7, 1.0, -dz * 0.7));
      vec3 V = normalize(cameraPosition - vWorld);
      float fres = 0.04 + 0.96 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
      vec2 uv = vUv.xy / vUv.w + N.xz * 0.014;
      vec3 refl = texture2D(tDiffuse, uv).rgb;
      vec3 col = mix(color, refl, clamp(0.5 + fres * 1.1, 0.0, 0.96));
      vec3 H = normalize(uSun + V);
      col += vec3(1.0, 0.88, 0.72) * pow(max(dot(N, H), 0.0), 600.0) * 3.0;
      gl_FragColor = vec4(col, 1.0);
    }`,
};

function Pool({ q, time, world }: { q: Quality; time: { value: number }; world: World }) {
  const { size, viewport, camera } = useThree();
  const coping = useMemo(() => {
    const t = concreteTexture({ base: '#d9d3ca' });
    t.repeat.set(4, 0.3);
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, color: '#ece6dd' });
  }, []);
  const reflector = useMemo(() => {
    const r = new Reflector(new THREE.PlaneGeometry(POOL.x * 2, POOL.z1 - POOL.z0), {
      textureWidth: Math.round(size.width * viewport.dpr * q.reflect),
      textureHeight: Math.round(size.height * viewport.dpr * q.reflect),
      clipBias: 0.003,
      multisample: 0,
      shader: WaterShader,
    });
    r.rotation.x = -Math.PI / 2;
    r.position.set(0, 0.07, (POOL.z0 + POOL.z1) / 2);
    (r.material as THREE.ShaderMaterial).uniforms.uTime = time;
    return r;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  useEffect(() => {
    // we render the reflection ourselves, once per frame and before the main pass (never inside
    // the glass's transmission pass). It sees layer 0 plus the stand-in bottle on layer 3.
    type Draw = (gl: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera) => void;
    const draw = reflector.onBeforeRender.bind(reflector) as unknown as Draw;
    reflector.onBeforeRender = () => {};
    reflector.getReflectionCamera(camera).layers.mask = (1 << 0) | (1 << 3);
    world.reflect = draw;
    return () => {
      world.reflect = undefined;
      reflector.dispose();
    };
  }, [reflector, camera, world]);

  const cz = (POOL.z0 + POOL.z1) / 2;
  const d = POOL.z1 - POOL.z0;
  return (
    <group>
      <primitive object={reflector} />
      <mesh position={[0, 0.1, POOL.z0 - 0.15]} material={coping} receiveShadow>
        <boxGeometry args={[POOL.x * 2 + 0.6, 0.2, 0.3]} />
      </mesh>
      <mesh position={[0, 0.1, POOL.z1 + 0.15]} material={coping} receiveShadow>
        <boxGeometry args={[POOL.x * 2 + 0.6, 0.2, 0.3]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (POOL.x + 0.15), 0.1, cz]} material={coping} receiveShadow>
          <boxGeometry args={[0.3, 0.2, d]} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------------- meadow ---------------- */

function Meadow({ q, time }: { q: Quality; time: { value: number } }) {
  const uniforms = useMemo(() => windUniforms(time, 0, 1), [time]);
  const blade = useMemo(() => bladeGeometry(4), []);
  const gMat = useMemo(() => grassMaterial(uniforms), [uniforms]);
  const fMat = useMemo(() => flowerMaterial(uniforms), [uniforms]);
  const flowerGeo = useMemo(() => new THREE.IcosahedronGeometry(1, 1), []);
  const front = useRef<THREE.InstancedMesh>(null);
  const mid = useRef<THREE.InstancedMesh>(null);
  const back = useRef<THREE.InstancedMesh>(null);
  const flowers = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const clump = (x: number, z: number) => 0.5 + 0.5 * Math.sin(x * 0.62 + Math.sin(z * 0.9) * 1.7) * Math.cos(z * 0.77 - x * 0.21);
    const half = PLINTH_W / 2 + 0.04;
    const blocked = (x: number, z: number) =>
      (Math.abs(x) < POOL.x + 0.35 && z > POOL.z0 - 0.35 && z < POOL.z1 + 0.35) || (Math.abs(x) < half && Math.abs(z) < half);
    const frontPlace = (): [number, number] | null => {
      const x = -22 + Math.random() * 44;
      const z = POOL.z1 + 0.3 + Math.pow(Math.random(), 0.9) * 13;
      return blocked(x, z) ? null : [x, z];
    };
    const midPlace = (): [number, number] | null => {
      // lush around the plinth and along the pool
      const r = Math.pow(Math.random(), 0.75) * 15;
      const a = Math.random() * Math.PI * 2;
      const x = Math.cos(a) * r * 1.2;
      const z = Math.sin(a) * r * 0.5 - 1.2;
      if (z > POOL.z1 + 0.3 || z < -8.5) return null;
      return blocked(x, z) ? null : [x, z];
    };
    // keep the grass low right at the plinth so it stays a clean block
    const nearPlinth = (x: number, z: number) => Math.min(1, Math.max(Math.abs(x), Math.abs(z)) / 4.5);
    const frontH = (x: number, z: number) => (0.2 + clump(x, z) * 0.42 + Math.random() * 0.28) * (0.6 + 0.4 * Math.min(1, (z - POOL.z1) / 4));
    const midH = (x: number, z: number) => (0.2 + clump(x, z) * 0.5 + Math.random() * 0.28) * (0.3 + 0.7 * nearPlinth(x, z));
    if (front.current) scatterGrass(front.current, { count: q.front, place: frontPlace, height: frontH });
    if (mid.current) scatterGrass(mid.current, { count: q.mid, place: midPlace, height: midH });
    if (back.current)
      scatterGrass(back.current, {
        count: q.back,
        place: () => [(Math.random() - 0.5) * 80, -8 - Math.pow(Math.random(), 1.3) * 24],
        height: (x, z) => 0.35 + clump(x, z) * 0.55 + Math.random() * 0.3,
      });
    if (flowers.current)
      scatterFlowers(flowers.current, {
        count: q.flowers,
        place: () => {
          const p = Math.random() < 0.55 ? frontPlace() : midPlace();
          if (!p) return null;
          return clump(p[0] * 1.3, p[1] * 1.3) > 0.55 || Math.random() < 0.15 ? p : null;
        },
        height: (x, z) => (z > POOL.z1 ? frontH(x, z) : midH(x, z)) * 0.95 + 0.06,
      });
  }, [q]);

  return (
    <group>
      <instancedMesh ref={front} args={[blade, gMat, q.front]} frustumCulled={false} layers={1} />
      <instancedMesh ref={mid} args={[blade, gMat, q.mid]} frustumCulled={false} layers={1} />
      <instancedMesh ref={back} args={[blade, gMat, q.back]} frustumCulled={false} layers={1} />
      <instancedMesh ref={flowers} args={[flowerGeo, fMat, q.flowers]} frustumCulled={false} layers={1} />
    </group>
  );
}

/* ---------------- light ---------------- */

function Light({ q, world }: { q: Quality; world: World }) {
  const light = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const sky = useMemo(skyMaterial, []);
  const { gl, scene } = useThree();
  useEffect(() => {
    const l = light.current;
    if (!l) return;
    l.target.position.set(0, 0, -1);
    l.target.updateMatrixWorld();
    const cam = l.shadow.camera;
    cam.left = -20;
    cam.right = 20;
    cam.top = 14;
    cam.bottom = -14;
    cam.near = 1;
    cam.far = 60;
    // cast from layer 0 and the real glass (layer 2), not the reflection's stand-in
    cam.layers.mask = (1 << 0) | (1 << 2);
    cam.updateProjectionMatrix();
    world.sun = l;
    world.hemi = hemi.current ?? undefined;
    world.sky = sky;
    world.applied = -1;
    // shadows only re-render when the story moves something
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    const ids = [60, 300, 900].map((ms) => window.setTimeout(() => (world.shadowDirty = true), ms));
    return () => {
      ids.forEach(clearTimeout);
      world.sun = world.hemi = world.sky = undefined;
    };
  }, [gl, sky, world]);

  // image-based light from the sky dome
  useEffect(() => {
    const env = new THREE.Scene();
    env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMaterial()));
    const ground = new THREE.Mesh(new THREE.CircleGeometry(50, 32), new THREE.MeshBasicMaterial({ color: '#8a7d68' }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -2;
    env.add(ground);
    // a soft window panel, so the glass and the gold have something to catch
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.8, 2.3) }));
    panel.position.set(-18, 10, 16);
    panel.lookAt(0, 0, 0);
    env.add(panel);
    // two tall strip lights, like a product shoot: they run down the glass's rounded corners
    for (const [x, z, k] of [[-30, 26, 4], [32, 20, 2.6]] as const) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(3, 22), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k * 0.92, k * 0.82) }));
      strip.position.set(x, 4, z);
      strip.lookAt(0, 4, 0);
      env.add(strip);
    }
    const pmrem = new THREE.PMREMGenerator(gl);
    const rt = pmrem.fromScene(env, 0.02);
    scene.environment = rt.texture;
    scene.environmentIntensity = 0.42;
    return () => {
      scene.environment = null;
      rt.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return (
    <>
      <hemisphereLight ref={hemi} args={['#dde6ec', '#a39278', 0.45]} />
      <directionalLight
        ref={light}
        position={SUN_DAY.toArray()}
        color="#ffd29e"
        intensity={5.8}
        castShadow
        shadow-mapSize={[q.shadow, q.shadow]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.035}
        shadow-radius={q.tier === 'high' ? 7 : 4}
        shadow-blurSamples={q.tier === 'high' ? 20 : 10}
      />
      <mesh material={sky} renderOrder={-1}>
        <sphereGeometry args={[150, 48, 24]} />
      </mesh>
    </>
  );
}

/* ---------------- post-processing ---------------- */

function compositeMaterial(taps: number) {
  return new THREE.ShaderMaterial({
    defines: { TAPS: taps },
    uniforms: {
      tColor: { value: null },
      tDepth: { value: null },
      uRes: { value: new THREE.Vector2(1, 1) },
      uNear: { value: 0.3 },
      uFar: { value: 220 },
      uFocus: { value: 12 },
      uNearBlur: { value: 0.13 },
      uFarBlur: { value: 0.16 },
      uMaxR: { value: 14 },
      uTime: { value: 0 },
      uGrain: { value: 0.035 },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D tColor;
      uniform sampler2D tDepth;
      uniform vec2 uRes;
      uniform float uNear, uFar, uFocus, uNearBlur, uFarBlur, uMaxR, uTime, uGrain;
      varying vec2 vUv;
      float linDepth(float d) { float z = d * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
      float coc(vec2 uv) {
        float z = linDepth(texture2D(tDepth, uv).x);
        float c = z < uFocus ? (uFocus - z) / max(z, 0.01) * uNearBlur : (z - uFocus) / z * uFarBlur;
        return clamp(c, 0.0, 1.0);
      }
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        float c0 = coc(vUv);
        vec2 px = 1.0 / uRes;
        vec2 ca = (vUv - 0.5) * 0.0007;
        vec3 acc = vec3(texture2D(tColor, vUv + ca).r, texture2D(tColor, vUv).g, texture2D(tColor, vUv - ca).b);
        float wsum = 1.0;
        float jitter = hash(gl_FragCoord.xy) * 6.2831;
        for (int i = 0; i < TAPS; i++) {
          float fi = float(i) + 0.5;
          float r = sqrt(fi / float(TAPS));
          float a = fi * 2.39996 + jitter;
          float dist = r * uMaxR;
          vec2 suv = vUv + vec2(cos(a), sin(a)) * dist * px;
          float cs = coc(suv);
          float reach = max(cs, c0) * uMaxR;
          float w = clamp(reach - dist + 1.0, 0.0, 1.0);
          acc += texture2D(tColor, suv).rgb * w;
          wsum += w;
        }
        vec3 col = acc / wsum;
        float l = dot(col, vec3(0.299, 0.587, 0.114));
        col *= mix(vec3(0.97, 0.99, 1.03), vec3(1.05, 1.0, 0.92), smoothstep(0.05, 0.9, l));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        vec2 q = vUv - 0.5;
        gl_FragColor.rgb *= mix(1.0, smoothstep(0.95, 0.25, length(q * vec2(1.0, 0.8))), 0.38);
        gl_FragColor.rgb += (hash(vUv * uRes + fract(uTime) * 91.7) - 0.5) * uGrain;
      }`,
  });
}

type Pose = { focus: number; near: number; far: number };

/**
 * Pictures for the page further down. Each one has its own subject (a screen, the label, a poster,
 * the billboard, the horizon), so the page never shows the same bottle twice.
 */
type Shot = { name: ShotName; p: number; pos: [number, number, number]; target: [number, number, number]; near: number; far: number; wide?: boolean; mail?: boolean };
const SHOTS: Shot[] = [
  { name: 'web', p: 0.8, pos: [-0.75, 1.25, 3.0], target: [-2.3, 1.05, 0.55], near: 0.06, far: 0.12 },
  { name: 'brand', p: 0.5, pos: [0.42, 1.3, 1.55], target: [0, 1.18, 0.33], near: 0.1, far: 0.2 },
  { name: 'mail', p: 0.8, pos: [0.95, 1.2, 3.1], target: [1.95, 1.1, 0.75], near: 0.06, far: 0.14, mail: true },
  { name: 'social', p: 1, pos: [2.9, 0.75, 3.0], target: [1.95, 1.2, 0.75], near: 0.08, far: 0.12 },
  { name: 'content', p: 0.5, pos: [1.6, 0.85, 5.4], target: [0, 0.95, 0], near: 0.04, far: 0.12 },
  { name: 'ads', p: 1, pos: [1.2, 0.9, 0.2], target: [-0.5, 1.6, -5.2], near: 0.12, far: 0.04 },
  { name: 'horizon', p: 1, pos: [6.5, 0.6, 7.2], target: [3, 1.3, -12], near: 0.12, far: 0.03, wide: true },
  { name: 'poster', p: 0.52, pos: [-2.25, 1.0, 1.25], target: [-3.5, 0.96, -1.5], near: 0.08, far: 0.1 },
];

function Pipeline({ q, pose, onFirst, time, world }: { q: Quality; pose: RefObject<Pose>; onFirst?: () => void; time: { value: number }; world: World }) {
  const { gl, scene, camera, size, viewport, setDpr } = useThree();
  const p = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: q.msaa,
      depthTexture: new THREE.DepthTexture(1, 1),
    });
    const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.2, 0.55, 1.35);
    const mat = compositeMaterial(q.taps);
    const quad = new FullScreenQuad(mat);
    return { rt, bloom, mat, quad, bloomOn: q.bloom };
  }, [q]);
  const st = useRef({ frames: 0, acc: 0, first: false, shot: 0, tuned: false, t0: 0 });

  useEffect(() => {
    world.bloom = p.bloom;
    world.applied = -1;
    gl.transmissionResolutionScale = q.transmission;
  }, [gl, p, q, world]);

  useEffect(() => {
    const v = gl.getDrawingBufferSize(new THREE.Vector2());
    p.rt.setSize(v.x, v.y);
    p.bloom.setSize(v.x, v.y);
    p.mat.uniforms.uRes.value.set(v.x, v.y);
    p.mat.uniforms.uMaxR.value = 13 * viewport.dpr;
  }, [gl, p, size, viewport.dpr]);

  useEffect(
    () => () => {
      world.bloom = undefined;
      p.rt.depthTexture?.dispose();
      p.rt.dispose();
      p.bloom.dispose();
      p.mat.dispose();
      p.quad.dispose();
    },
    [p, world],
  );

  const draw = (dt: number, near: number, far: number, focus: number) => {
    const u = p.mat.uniforms;
    if (world.shadowDirty) {
      gl.shadowMap.needsUpdate = true;
      world.shadowDirty = false;
    }
    camera.updateMatrixWorld();
    world.reflect?.(gl, scene, camera);
    gl.setRenderTarget(p.rt);
    gl.clear();
    gl.render(scene, camera);
    if (p.bloomOn) p.bloom.render(gl, null as unknown as THREE.WebGLRenderTarget, p.rt, dt, false);
    gl.setRenderTarget(null);
    u.tColor.value = p.rt.texture;
    u.tDepth.value = p.rt.depthTexture;
    u.uFocus.value = focus;
    u.uNearBlur.value = near;
    u.uFarBlur.value = far;
    u.uTime.value = time.value;
    p.quad.render(gl);
  };

  const takeShot = (s: Shot) => {
    const cam = camera as THREE.PerspectiveCamera;
    const savedPos = cam.position.clone();
    const savedQuat = cam.quaternion.clone();
    const W = gl.domElement.width;
    const H = gl.domElement.height;
    // the wide picture fills a tall card on phones, so take it upright there
    const aspect = s.wide ? (W < H ? 0.75 : 16 / 9) : 0.8;
    const cw = Math.min(W, Math.round(H * aspect));
    const ch = Math.round(cw / aspect);
    const out = Math.min(s.wide ? 1800 : 900, cw);
    // keep the same framing on any screen shape: the crop always sees the camera's normal height
    const fov = cam.fov;
    if (ch < H) {
      cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (H / ch)));
      cam.updateProjectionMatrix();
    }
    const portrait = world.portrait;
    world.portrait = false;
    applyStory(world, scene, s.p);
    cam.position.set(...s.pos);
    const target = new THREE.Vector3(...s.target);
    cam.lookAt(target);
    const phone = world.screens?.phone;
    if (s.mail && phone) phone.face.emissiveMap = phone.mail;
    draw(0.016, s.near, s.far, cam.position.distanceTo(target));
    if (phone) phone.face.emissiveMap = phone.post;
    const c = document.createElement('canvas');
    c.width = out;
    c.height = Math.round(out / aspect);
    c.getContext('2d')!.drawImage(gl.domElement, (W - cw) / 2, (H - ch) / 2, cw, ch, 0, 0, c.width, c.height);
    c.toBlob((b) => b && setShot(s.name, URL.createObjectURL(b)), 'image/jpeg', 0.86);
    cam.position.copy(savedPos);
    cam.quaternion.copy(savedQuat);
    if (cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    world.portrait = portrait;
    applyStory(world, scene, world.p);
    world.applied = world.p;
  };

  useFrame((state, dt) => {
    const s = st.current;
    time.value = state.clock.elapsedTime;
    if (world.applied !== world.p) {
      applyStory(world, scene, world.p);
      world.applied = world.p;
    }
    const ps = pose.current!;
    draw(dt, ps.near, ps.far, ps.focus);
    if (!s.first) {
      s.first = true;
      s.t0 = state.clock.elapsedTime;
      requestAnimationFrame(() => onFirst?.());
    }
    s.frames++;
    if (!s.tuned && s.frames > 50) {
      s.acc += dt;
      if (s.frames >= 140) {
        s.tuned = true;
        const avg = s.acc / 90;
        if (avg > 1 / 42) {
          p.bloomOn = false;
          setDpr(Math.max(1, Math.min(viewport.dpr, 1.25) * (avg > 1 / 28 ? 0.8 : 1)));
        }
      }
    }
    // one picture per frame once the scene has settled, then redraw the live view
    if (world.product && s.shot < SHOTS.length && state.clock.elapsedTime - s.t0 > 3.4) {
      try {
        takeShot(SHOTS[s.shot]);
      } catch (e) {
        console.warn('[hero] shot failed', e);
      }
      s.shot++;
      draw(dt, ps.near, ps.far, ps.focus);
      // with an on-demand frame loop (reduced motion), ask for the next frame until all are taken
      if (s.shot < SHOTS.length) state.invalidate();
    }
  }, 1);

  return null;
}

/* ---------------- camera ---------------- */

function Rig({ signal, reduced, pose, world }: { signal: BackdropSignal; reduced: boolean; pose: RefObject<Pose>; world: World }) {
  const { camera, size } = useThree();
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  useEffect(() => {
    camera.layers.enable(1);
    camera.layers.enable(2);
    if (reduced) return;
    const on = (e: PointerEvent) => {
      pointer.current.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', on, { passive: true });
    return () => window.removeEventListener('pointermove', on);
  }, [camera, reduced]);

  const pos = useMemo(() => new THREE.Vector3(), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame((s, dt) => {
    const ptr = pointer.current;
    const k = 1 - Math.exp(-dt * 2);
    ptr.x += (ptr.tx - ptr.x) * k;
    ptr.y += (ptr.ty - ptr.y) * k;
    // ease the story a touch on top of the scrubbed scroll
    const goal = signal.p;
    const sp = reduced ? goal : world.p + (goal - world.p) * (1 - Math.exp(-dt * 7));
    world.p = Math.abs(goal - sp) < 0.0004 ? goal : sp;
    const portrait = size.height > size.width * 1.05;
    if (portrait !== world.portrait) {
      world.portrait = portrait;
      world.applied = -1;
    }

    const t = reduced ? 0 : s.clock.elapsedTime;
    cameraAt(world.p, world.portrait, pos, target);
    const ease = 1 - signal.intro;
    const drift = Math.sin(t * 0.07) * 0.18;
    camera.position.set(pos.x + drift + ptr.x * 0.35 + ease * 0.6, pos.y - ptr.y * 0.08 + ease * 0.7, pos.z + ease * 2.4);
    camera.lookAt(target.x + ptr.x * 0.12, target.y + ptr.y * 0.05 + ease * 0.3, target.z);
    const ps = pose.current!;
    ps.focus = camera.position.distanceTo(BOTTLE_CENTER);
    ps.near = 0.13;
    ps.far = 0.16 - clamp01(world.p * 4 - 3) * 0.1;
  });
  return null;
}

function RedrawOnShow() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const ids = [200, 800, 2000, 3800, 4200].map((ms) => window.setTimeout(() => invalidate(), ms));
    const on = () => document.visibilityState === 'visible' && invalidate();
    document.addEventListener('visibilitychange', on);
    window.addEventListener('pageshow', on);
    window.addEventListener('resize', on);
    return () => {
      ids.forEach(clearTimeout);
      document.removeEventListener('visibilitychange', on);
      window.removeEventListener('pageshow', on);
      window.removeEventListener('resize', on);
    };
  }, [invalidate]);
  return null;
}

type Props = { signal: BackdropSignal; active: boolean; reduced: boolean; onReady?: () => void };

export default function HeroBackdrop({ signal, active, reduced, onReady }: Props) {
  const q = useMemo(pickQuality, []);
  const pose = useRef<Pose>({ focus: 12, near: 0.13, far: 0.16 });
  const time = useMemo(() => ({ value: 0 }), []);
  const world = useMemo<World>(() => ({ p: signal.p, applied: -1, portrait: false, shadowDirty: true }), [signal]);
  return (
    <Canvas
      shadows={{ type: THREE.VSMShadowMap }}
      dpr={[1, Math.min(q.dpr, window.devicePixelRatio || 1)]}
      gl={{ antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: reduced }}
      camera={{ fov: 36, near: 0.3, far: 220, position: [0, 2, 14] }}
      frameloop={reduced ? 'demand' : active ? 'always' : 'never'}
      onCreated={({ gl, scene }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.04;
        scene.background = new THREE.Color('#e6e2d9');
        scene.fog = new THREE.Fog('#e9e1d4', 30, 140);
      }}
    >
      <Light q={q} world={world} />
      <Land />
      <Pool q={q} time={time} world={world} />
      <Meadow q={q} time={time} />
      <Story q={q} world={world} />
      <Rig signal={signal} reduced={reduced} pose={pose} world={world} />
      <Pipeline q={q} pose={pose} time={time} world={world} onFirst={onReady} />
      {reduced && <RedrawOnShow />}
    </Canvas>
  );
}
