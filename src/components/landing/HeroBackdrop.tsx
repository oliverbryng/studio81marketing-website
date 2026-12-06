import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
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
import { setShot, type ShotName } from './shots';

/*
 * The hero "photograph", rendered live: a concrete colonnade on a polished terrace at golden hour,
 * a still reflecting pool, and a meadow of ~90k wind-blown grass blades with wildflowers.
 *
 * Rendering: soft (VSM) sun shadows baked once (nothing that casts moves), image-based light from
 * the sky, a planar reflection for the pool, then our own post pass — depth-of-field from the depth
 * buffer (foreground grass falls out of focus like a lens), bloom, warm grade, vignette, fine grain.
 * Quality scales with the device and drops itself if frames run slow.
 */

export type BackdropSignal = { intro: number };

type Quality = {
  tier: 'high' | 'low';
  dpr: number;
  msaa: number;
  front: number;
  back: number;
  flowers: number;
  shadow: number;
  reflect: number;
  bloom: boolean;
  taps: number;
};

function pickQuality(): Quality {
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const cores = navigator.hardwareConcurrency || 8;
  const low = small || cores <= 4;
  return low
    ? { tier: 'low', dpr: 1.25, msaa: 0, front: 26000, back: 5000, flowers: 220, shadow: 2048, reflect: 0.3, bloom: false, taps: 12 }
    : { tier: 'high', dpr: 1.6, msaa: 2, front: 64000, back: 14000, flowers: 600, shadow: 4096, reflect: 0.4, bloom: true, taps: 20 };
}

const SUN = new THREE.Vector3(-13, 8.5, 10);
const SUN_DIR = SUN.clone().normalize();
const STEP = 2.7;
const DECK = 0.32; // terrace height
const POOL = { x: 17, z0: 6.15, z1: 8.65 };

/* ---------------- materials ---------------- */

/** Darken a material toward the ground — cheap ambient occlusion where pillars meet the deck. */
function withGroundAO(m: THREE.MeshStandardMaterial, y0: number, y1: number, min = 0.62) {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vWY;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvec4 aoP = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\naoP = instanceMatrix * aoP;\n#endif\nvWY = (modelMatrix * aoP).y;',
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vWY;')
      .replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb *= mix(${min.toFixed(2)}, 1.0, smoothstep(${y0.toFixed(2)}, ${y1.toFixed(2)}, vWY));`);
  };
  m.customProgramCacheKey = () => `gao-${y0}-${y1}-${min}`;
  return m;
}

function useMaterials() {
  return useMemo(() => {
    const shaftTex = concreteTexture({ base: '#e2ddd5' });
    shaftTex.repeat.set(1, 7);
    const deckTex = concreteTexture({ base: '#ddd6cc', seams: 4, size: 1024, grain: 10 });
    deckTex.repeat.set(42 / 6.4, 8.2 / 6.4);
    const roughTex = concreteTexture({ base: '#d9d3ca' });
    roughTex.repeat.set(10, 1.5);

    return {
      shaft: withGroundAO(
        new THREE.MeshStandardMaterial({ map: shaftTex, bumpMap: shaftTex, bumpScale: 0.35, roughness: 0.84, color: '#f3eee6' }),
        DECK,
        DECK + 1.6,
      ),
      trim: new THREE.MeshStandardMaterial({ map: roughTex, roughness: 0.86, color: '#ece6dd' }),
      // polished terrazzo-like deck: the sky glances off it
      deck: withGroundAO(
        new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.24, metalness: 0, color: '#ece6dc', envMapIntensity: 1.25 }),
        DECK,
        DECK + 0.01,
        1,
      ),
      soffit: new THREE.MeshStandardMaterial({ map: roughTex, roughness: 0.9, color: '#e4ddd2' }),
      ground: new THREE.MeshStandardMaterial({ color: '#6f6b45', roughness: 1 }),
      hills: new THREE.MeshStandardMaterial({ color: '#8c8c66', roughness: 1, flatShading: false }),
    };
  }, []);
}

/* ---------------- architecture ---------------- */

function Colonnade() {
  const m = useMaterials();
  const xs = useMemo(() => {
    const out: number[] = [];
    for (let x = -STEP * 7; x <= STEP * 7 + 0.01; x += STEP) out.push(x);
    return out;
  }, []);
  const rows = [0, 4];
  const shaftH = 6.2;
  const baseH = 0.18;
  const capH = 0.2;
  const top = DECK + baseH + shaftH + capH;

  const shaftGeo = useMemo(() => new RoundedBoxGeometry(0.68, shaftH, 0.68, 3, 0.035), []);
  const baseGeo = useMemo(() => new RoundedBoxGeometry(0.88, baseH, 0.88, 2, 0.02), []);
  const capGeo = useMemo(() => new RoundedBoxGeometry(0.92, capH, 0.92, 2, 0.02), []);
  const beamGeo = useMemo(() => new THREE.BoxGeometry(0.52, 0.6, 4.9), []);

  const refs = {
    shaft: useRef<THREE.InstancedMesh>(null),
    base: useRef<THREE.InstancedMesh>(null),
    cap: useRef<THREE.InstancedMesh>(null),
    beam: useRef<THREE.InstancedMesh>(null),
  };
  const count = xs.length * rows.length;

  useEffect(() => {
    const o = new THREE.Object3D();
    const set = (mesh: THREE.InstancedMesh | null, fn: (x: number, z: number, i: number) => void) => {
      if (!mesh) return;
      let i = 0;
      for (const z of rows)
        for (const x of xs) {
          fn(x, z, i);
          o.updateMatrix();
          mesh.setMatrixAt(i++, o.matrix);
        }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    };
    set(refs.shaft.current, (x, z) => o.position.set(x, DECK + baseH + shaftH / 2, z));
    set(refs.base.current, (x, z) => o.position.set(x, DECK + baseH / 2, z));
    set(refs.cap.current, (x, z) => o.position.set(x, DECK + baseH + shaftH + capH / 2, z));
    const beam = refs.beam.current;
    if (beam) {
      xs.forEach((x, i) => {
        o.position.set(x, top + 0.3, 2);
        o.updateMatrix();
        beam.setMatrixAt(i, o.matrix);
      });
      beam.instanceMatrix.needsUpdate = true;
      beam.computeBoundingSphere();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [xs]);

  return (
    <group>
      {/* terrace: rough sides, polished top */}
      <mesh position={[0, DECK / 2, 0.9]} material={m.trim} castShadow receiveShadow>
        <boxGeometry args={[42, DECK, 8.2]} />
      </mesh>
      <mesh position={[0, DECK + 0.002, 0.9]} rotation-x={-Math.PI / 2} material={m.deck} receiveShadow>
        <planeGeometry args={[42, 8.2]} />
      </mesh>
      {/* two shallow steps down to the pool */}
      <mesh position={[0, 0.105, 5.22]} material={m.trim} castShadow receiveShadow>
        <boxGeometry args={[42, 0.21, 0.44]} />
      </mesh>
      <mesh position={[0, 0.05, 5.66]} material={m.trim} receiveShadow>
        <boxGeometry args={[42, 0.1, 0.44]} />
      </mesh>
      {/* low back wall */}
      <mesh position={[0, DECK + 0.45, -3.0]} material={m.trim} castShadow receiveShadow>
        <boxGeometry args={[42, 0.9, 0.36]} />
      </mesh>

      <instancedMesh ref={refs.shaft} args={[shaftGeo, m.shaft, count]} castShadow receiveShadow />
      <instancedMesh ref={refs.base} args={[baseGeo, m.trim, count]} castShadow receiveShadow />
      <instancedMesh ref={refs.cap} args={[capGeo, m.trim, count]} castShadow receiveShadow />
      <instancedMesh ref={refs.beam} args={[beamGeo, m.soffit, xs.length]} castShadow receiveShadow />

      {/* long beams + roof slab */}
      {rows.map((z) => (
        <mesh key={z} position={[0, top + 0.3, z]} material={m.soffit} castShadow receiveShadow>
          <boxGeometry args={[42, 0.6, 0.72]} />
        </mesh>
      ))}
      <mesh position={[0, top + 0.82, 2]} material={m.soffit} castShadow receiveShadow>
        <boxGeometry args={[42.6, 0.44, 6.4]} />
      </mesh>

      {/* ground beyond the terrace */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.001, 0]} material={m.ground} receiveShadow>
        <planeGeometry args={[240, 240]} />
      </mesh>
      <Landscape hills={m.hills} />
    </group>
  );
}

function Landscape({ hills }: { hills: THREE.Material }) {
  const hillGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(320, 90, 160, 30);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i); // -45..45 (local), far edge = -45
      const far = THREE.MathUtils.smoothstep(-z, -10, 45);
      const h = (Math.sin(x * 0.035) * 0.5 + 0.5) * 7 + Math.sin(x * 0.11 + 1.3) * 1.6 + Math.sin(x * 0.27) * 0.5;
      p.setY(i, Math.max(0, h * far - 0.4));
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <>
      <mesh geometry={hillGeo} material={hills} position={[0, 0, -62]} />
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
    uSun: { value: SUN_DIR },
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
      vec3 N = normalize(vec3(-dx * 0.9, 1.0, -dz * 0.9));
      vec3 V = normalize(cameraPosition - vWorld);
      float fres = 0.04 + 0.96 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
      vec2 uv = vUv.xy / vUv.w + N.xz * 0.018;
      vec3 refl = texture2D(tDiffuse, uv).rgb;
      vec3 col = mix(color, refl, clamp(0.45 + fres * 1.1, 0.0, 0.96));
      vec3 H = normalize(uSun + V);
      col += vec3(1.0, 0.88, 0.72) * pow(max(dot(N, H), 0.0), 600.0) * 3.0;
      gl_FragColor = vec4(col, 1.0);
    }`,
};

function Pool({ q, time }: { q: Quality; time: { value: number } }) {
  const { size, viewport } = useThree();
  const coping = useMaterials().trim;
  const reflector = useMemo(() => {
    const w = POOL.x * 2;
    const d = POOL.z1 - POOL.z0;
    const r = new Reflector(new THREE.PlaneGeometry(w, d), {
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
  useEffect(() => () => reflector.dispose(), [reflector]);

  const cz = (POOL.z0 + POOL.z1) / 2;
  const d = POOL.z1 - POOL.z0;
  return (
    <group>
      <primitive object={reflector} />
      {/* coping stones */}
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
  const back = useRef<THREE.InstancedMesh>(null);
  const flowers = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const clump = (x: number, z: number) => 0.5 + 0.5 * Math.sin(x * 0.62 + Math.sin(z * 0.9) * 1.7) * Math.cos(z * 0.77 - x * 0.21);
    const inPool = (x: number, z: number) => Math.abs(x) < POOL.x + 0.35 && z < POOL.z1 + 0.4;
    const frontPlace = (): [number, number] | null => {
      const x = -26 + Math.random() * 46;
      // denser toward the camera so the foreground is lush
      const z = 5.95 + Math.pow(Math.random(), 0.9) * 16;
      if (inPool(x, z)) return null;
      return [x, z];
    };
    const frontH = (x: number, z: number) => 0.26 + clump(x, z) * 0.5 + Math.random() * 0.32 + Math.max(0, z - 13) * 0.025;
    if (front.current) scatterGrass(front.current, { count: q.front, place: frontPlace, height: frontH });
    if (back.current)
      scatterGrass(back.current, {
        count: q.back,
        place: () => [(Math.random() - 0.5) * 70, -3.5 - Math.pow(Math.random(), 1.4) * 22],
        height: (x, z) => 0.35 + clump(x, z) * 0.55 + Math.random() * 0.3,
      });
    if (flowers.current)
      scatterFlowers(flowers.current, {
        count: q.flowers,
        place: () => {
          const p = frontPlace();
          if (!p) return null;
          // flowers gather in drifts
          return clump(p[0] * 1.3, p[1] * 1.3) > 0.55 || Math.random() < 0.15 ? p : null;
        },
        height: (x, z) => frontH(x, z) * 0.95 + 0.06,
      });
  }, [q]);

  return (
    <group>
      <instancedMesh ref={front} args={[blade, gMat, q.front]} frustumCulled={false} layers={1} />
      <instancedMesh ref={back} args={[blade, gMat, q.back]} frustumCulled={false} layers={1} />
      <instancedMesh ref={flowers} args={[flowerGeo, fMat, q.flowers]} frustumCulled={false} layers={1} />
    </group>
  );
}

/* ---------------- light ---------------- */

function Light({ q }: { q: Quality }) {
  const light = useRef<THREE.DirectionalLight>(null);
  const { gl, scene } = useThree();
  useEffect(() => {
    const l = light.current;
    if (!l) return;
    l.target.position.set(0, 0, 2);
    l.target.updateMatrixWorld();
    const cam = l.shadow.camera;
    cam.left = -24;
    cam.right = 24;
    cam.top = 16;
    cam.bottom = -16;
    cam.near = 1;
    cam.far = 60;
    cam.updateProjectionMatrix();
    // nothing that casts a shadow moves: bake it, then stop updating
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    const ids = [60, 300, 900].map((ms) => window.setTimeout(() => (gl.shadowMap.needsUpdate = true), ms));
    return () => ids.forEach(clearTimeout);
  }, [gl]);

  // image-based light from the sky dome
  useEffect(() => {
    const env = new THREE.Scene();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMaterial());
    env.add(sky);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(50, 32), new THREE.MeshBasicMaterial({ color: '#8a7d68' }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -2;
    env.add(ground);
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
      <hemisphereLight args={['#dde6ec', '#a39278', 0.45]} />
      <directionalLight
        ref={light}
        position={SUN.toArray()}
        color="#ffd29e"
        intensity={5.8}
        castShadow
        shadow-mapSize={[q.shadow, q.shadow]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.035}
        shadow-radius={q.tier === 'high' ? 7 : 4}
        shadow-blurSamples={q.tier === 'high' ? 20 : 10}
      />
      <mesh material={useMemo(skyMaterial, [])} renderOrder={-1}>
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
      uFocus: { value: 14 },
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
        // centre sample with a whisper of chromatic aberration toward the edges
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
          // a sample counts if its own blur (or ours) reaches this far
          float reach = max(cs, c0) * uMaxR;
          float w = clamp(reach - dist + 1.0, 0.0, 1.0);
          acc += texture2D(tColor, suv).rgb * w;
          wsum += w;
        }
        vec3 col = acc / wsum;
        // warm grade: golden highlights, slightly cooler shadows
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

type Pose = { pos: THREE.Vector3; target: THREE.Vector3; focus: number };
const SHOTS: { name: ShotName; pos: [number, number, number]; target: [number, number, number]; near: number; far: number }[] = [
  { name: 'pool', pos: [3.2, 1.25, 8.84], target: [-3.4, 0.95, 2.6], near: 0.05, far: 0.08 },
  { name: 'grass', pos: [-1.2, 1.0, 15.2], target: [-6.5, 0.35, 10.2], near: 0.12, far: 0.5 },
  { name: 'ceiling', pos: [3.2, 1.5, 2.1], target: [-3.6, 5.9, 1.4], near: 0.05, far: 0.12 },
];

function Pipeline({ q, pose, onFirst, time }: { q: Quality; pose: RefObject<Pose>; onFirst?: () => void; time: { value: number } }) {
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
  const st = useRef({ frames: 0, acc: 0, first: false, shots: false, tuned: false, t0: 0 });

  useEffect(() => {
    const v = gl.getDrawingBufferSize(new THREE.Vector2());
    p.rt.setSize(v.x, v.y);
    p.bloom.setSize(v.x, v.y);
    p.mat.uniforms.uRes.value.set(v.x, v.y);
    p.mat.uniforms.uMaxR.value = 13 * viewport.dpr;
  }, [gl, p, size, viewport.dpr]);

  useEffect(
    () => () => {
      p.rt.depthTexture?.dispose();
      p.rt.dispose();
      p.bloom.dispose();
      p.mat.dispose();
      p.quad.dispose();
    },
    [p],
  );

  const draw = (dt: number, near = 0.13, far = 0.16, focus = pose.current?.focus ?? 14) => {
    const u = p.mat.uniforms;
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

  const takeShots = () => {
    const cam = camera as THREE.PerspectiveCamera;
    const savedPos = cam.position.clone();
    const savedQuat = cam.quaternion.clone();
    const W = gl.domElement.width;
    const H = gl.domElement.height;
    const cw = Math.round(H * 0.8);
    const out = 900;
    for (const s of SHOTS) {
      cam.position.set(...s.pos);
      const t = new THREE.Vector3(...s.target);
      cam.lookAt(t);
      cam.updateMatrixWorld();
      draw(0.016, s.near, s.far, cam.position.distanceTo(t));
      const c = document.createElement('canvas');
      c.width = out;
      c.height = Math.round(out / 0.8);
      c.getContext('2d')!.drawImage(gl.domElement, (W - cw) / 2, 0, cw, H, 0, 0, c.width, c.height);
      c.toBlob((b) => b && setShot(s.name, URL.createObjectURL(b)), 'image/jpeg', 0.86);
    }
    cam.position.copy(savedPos);
    cam.quaternion.copy(savedQuat);
    cam.updateMatrixWorld();
  };

  useFrame((state, dt) => {
    const s = st.current;
    time.value = state.clock.elapsedTime;
    draw(dt);
    if (!s.first) {
      s.first = true;
      s.t0 = state.clock.elapsedTime;
      requestAnimationFrame(() => onFirst?.());
    }
    // measure, then step quality down once if frames are slow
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
    if (!s.shots && state.clock.elapsedTime - s.t0 > 3.4) {
      s.shots = true;
      try {
        takeShots();
      } catch (e) {
        console.warn('[hero] shots failed', e);
      }
      draw(dt);
    }
  }, 1);

  return null;
}

/* ---------------- camera ---------------- */

function Rig({ signal, reduced, pose }: { signal: BackdropSignal; reduced: boolean; pose: RefObject<Pose> }) {
  const { camera, size } = useThree();
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  useEffect(() => {
    camera.layers.enable(1);
    if (reduced) return;
    const on = (e: PointerEvent) => {
      pointer.current.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', on, { passive: true });
    return () => window.removeEventListener('pointermove', on);
  }, [camera, reduced]);

  const target = useMemo(() => new THREE.Vector3(), []);
  const focusAt = useMemo(() => new THREE.Vector3(-1.4, 2.2, 2.4), []);
  useFrame((s, dt) => {
    const p = pointer.current;
    const k = 1 - Math.exp(-dt * 2);
    p.x += (p.tx - p.x) * k;
    p.y += (p.ty - p.y) * k;
    const t = reduced ? 0 : s.clock.elapsedTime;
    const intro = signal.intro;
    const portrait = size.height > size.width;
    const drift = Math.sin(t * 0.05) * 0.8;
    const ease = 1 - intro;
    camera.position.set(
      (portrait ? 3.6 : 5.4) + drift + p.x * 0.55 + ease * 1.2,
      1.9 - p.y * 0.1 + ease * 0.9,
      (portrait ? 20 : 15.6) + ease * 2.6,
    );
    target.set((portrait ? -2.4 : -1.7) + drift * 0.6 + p.x * 0.25, 2.75 + p.y * 0.06 + ease * 0.4, 1);
    camera.lookAt(target);
    if (pose.current) pose.current.focus = camera.position.distanceTo(focusAt);
  });
  return null;
}

function RedrawOnShow() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const ids = [200, 800, 2000, 3800].map((ms) => window.setTimeout(() => invalidate(), ms));
    const on = () => document.visibilityState === 'visible' && invalidate();
    document.addEventListener('visibilitychange', on);
    window.addEventListener('pageshow', on);
    return () => {
      ids.forEach(clearTimeout);
      document.removeEventListener('visibilitychange', on);
      window.removeEventListener('pageshow', on);
    };
  }, [invalidate]);
  return null;
}

type Props = { signal: BackdropSignal; active: boolean; reduced: boolean; onReady?: () => void };

export default function HeroBackdrop({ signal, active, reduced, onReady }: Props) {
  const q = useMemo(pickQuality, []);
  const pose = useRef<Pose>({ pos: new THREE.Vector3(), target: new THREE.Vector3(), focus: 14 });
  const time = useMemo(() => ({ value: 0 }), []);
  return (
    <Canvas
      shadows={{ type: THREE.VSMShadowMap }}
      dpr={[1, Math.min(q.dpr, window.devicePixelRatio || 1)]}
      gl={{ antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: reduced }}
      camera={{ fov: 36, near: 0.3, far: 220, position: [5.4, 1.5, 17] }}
      frameloop={reduced ? 'demand' : active ? 'always' : 'never'}
      onCreated={({ gl, scene }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.04;
        scene.background = new THREE.Color('#e6e2d9');
        scene.fog = new THREE.Fog('#e9e1d4', 30, 140);
      }}
    >
      <Light q={q} />
      <Colonnade />
      <Pool q={q} time={time} />
      <Meadow q={q} time={time} />
      <Rig signal={signal} reduced={reduced} pose={pose} />
      <Pipeline q={q} pose={pose} time={time} onFirst={onReady} />
      {reduced && <RedrawOnShow />}
    </Canvas>
  );
}
