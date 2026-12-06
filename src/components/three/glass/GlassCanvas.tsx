import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { textGeometry } from './textGeometry';

/*
 * The brand number as a studio product shot: solid "81" cut from optical glass (real
 * transmission + refraction, not a fake), lit by a monochrome softbox rig. Behind it, soft
 * light bars that the glass bends; on scroll the light sweeps across the bevels.
 * Monochrome end to end — no dispersion, no tint.
 *
 *   signal.intro  0 → 1   the piece rises, turns and settles; the lights come up
 *   signal.scroll 0 → 1   (hero) it turns, moves to centre stage and grows; the light sweeps
 */

export type GlassSignal = { intro: number; scroll: number };
export type GlassLayout = 'hero' | 'block';

const CAM_Z = 10;
const FOV = 30;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/* ---------------- studio light rig, baked into an environment map ---------------- */

function StudioEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const env = new THREE.Scene();
    env.background = new THREE.Color(0x000000);
    const geo = new THREE.PlaneGeometry(1, 1);
    const add = (w: number, h: number, pos: [number, number, number], rot: [number, number, number], i: number) => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i), side: THREE.DoubleSide }));
      m.scale.set(w, h, 1);
      m.position.set(...pos);
      m.rotation.set(...rot);
      env.add(m);
    };
    add(12, 5, [0, 7, 1], [Math.PI / 2, 0, 0], 2.2); // overhead softbox
    add(1.2, 14, [-7, 1, 1], [0, Math.PI / 2, 0], 7); // left strip — the hard edge on the bevels
    add(0.8, 14, [7, 1, -1], [0, -Math.PI / 2, 0], 4.5); // right strip
    add(16, 0.7, [0, 1.2, -8], [0, 0, 0], 2.4); // back rim line
    add(7, 1.4, [0, -2, 8], [0, Math.PI, 0], 1.1); // low front fill
    add(3, 3, [5, -4, 6], [0, -Math.PI / 4, 0], 0.8); // kicker
    const pmrem = new THREE.PMREMGenerator(gl);
    const rt = pmrem.fromScene(env, 0.035);
    scene.environment = rt.texture;
    return () => {
      scene.environment = null;
      rt.dispose();
      pmrem.dispose();
      geo.dispose();
      env.traverse((o) => (o as THREE.Mesh).material && ((o as THREE.Mesh).material as THREE.Material).dispose());
    };
  }, [gl, scene]);
  return null;
}

/* ---------------- backdrop: ink with soft light bars (what the glass bends) ---------------- */

const backdropVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const backdropFragment = /* glsl */ `
  uniform float uTime, uIntro, uShift, uCentre, uEdgeFade, uAspect;
  varying vec2 vUv;
  float bar(float x, float c, float w) { float d = (x - c) / w; return exp(-d * d); }
  void main() {
    vec2 uv = vUv;
    float x = uv.x;
    float sway = sin(uTime * 0.12) * 0.012;
    float c = uCentre + uShift;
    float L = 0.0;
    L += bar(x, c - 0.11 + sway, 0.018) * 1.0;         // hard key strip
    L += bar(x, c + 0.02 - sway, 0.055) * 0.55;        // broad soft box
    L += bar(x, c + 0.16 + sway * 2.0, 0.012) * 0.7;   // thin edge light
    float vert = smoothstep(0.06, 0.4, uv.y) * smoothstep(0.86, 0.56, uv.y); // bars fade top + bottom
    L *= vert;
    // a faint floor glow under the piece
    vec2 g = vec2((x - c) * uAspect, uv.y - 0.2);
    L += exp(-dot(g, g) * 18.0) * 0.08;
    // edge fade for framed (inner page) canvases
    vec2 e = smoothstep(vec2(0.0), vec2(uEdgeFade), uv) * smoothstep(vec2(0.0), vec2(uEdgeFade), 1.0 - uv);
    L *= mix(1.0, e.x * e.y, step(0.001, uEdgeFade));
    vec3 ink = vec3(0.0030);
    vec3 col = ink + vec3(L * 0.42 * uIntro);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

/* ---------------- drifting dust in the light ---------------- */

const dustVertex = /* glsl */ `
  uniform float uTime, uDpr, uIntro;
  attribute vec4 aRand;
  varying float vA;
  void main() {
    vec3 p = position;
    float n = aRand.x * 6.2831;
    p += vec3(sin(uTime * 0.11 + n), cos(uTime * 0.09 + n * 1.7), sin(uTime * 0.07 + n * 0.6)) * 0.35;
    p.y += mod(uTime * 0.04 * (0.3 + aRand.y), 6.0) - 3.0;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (1.0 + aRand.z * 2.2) * uDpr * (10.0 / -mv.z);
    vA = (0.15 + 0.45 * aRand.w) * uIntro * smoothstep(30.0, 6.0, -mv.z);
  }
`;
const dustFragment = /* glsl */ `
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d) * vA;
    if (a < 0.004) discard;
    gl_FragColor = vec4(vec3(1.0), a);
  }
`;

function Dust({ count, signal }: { count: number; signal: GlassSignal }) {
  const { gl } = useThree();
  const mat = useRef<THREE.ShaderMaterial>(null);
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const rnd = new Float32Array(count * 4);
    let s = 81;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (r() - 0.5) * 16;
      pos[i * 3 + 1] = (r() - 0.5) * 9;
      pos[i * 3 + 2] = -6 + r() * 12;
      for (let k = 0; k < 4; k++) rnd[i * 4 + k] = r();
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aRand', new THREE.BufferAttribute(rnd, 4));
    return g;
  }, [count]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uDpr: { value: 1 }, uIntro: { value: 0 } }), []);
  useFrame((state) => {
    if (!mat.current) return;
    mat.current.uniforms.uTime.value = state.clock.elapsedTime;
    mat.current.uniforms.uDpr.value = gl.getPixelRatio();
    mat.current.uniforms.uIntro.value = signal.intro;
  });
  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={mat}
        vertexShader={dustVertex}
        fragmentShader={dustFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/* ---------------- the piece ---------------- */

type SceneProps = {
  geometry: THREE.BufferGeometry;
  signal: GlassSignal;
  layout: GlassLayout;
  reduced: boolean;
  dust: number;
  onFirstFrame: () => void;
};

function GlassScene({ geometry, signal, layout, reduced, dust, onFirstFrame }: SceneProps) {
  const { size, gl, scene, camera } = useThree();
  const mesh = useRef<THREE.Mesh>(null);
  const group = useRef<THREE.Group>(null);
  const backdrop = useRef<THREE.ShaderMaterial>(null);
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const first = useRef(false);

  const aspect = useMemo(() => {
    const bb = geometry.boundingBox!;
    return (bb.max.x - bb.min.x) / (bb.max.y - bb.min.y);
  }, [geometry]);

  // World-space framing at the focus plane.
  const frame = useMemo(() => {
    const vh = 2 * CAM_Z * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const vw = vh * (size.width / size.height);
    if (layout === 'block') {
      const h = Math.min(vh * 0.62, (vw * 0.84) / aspect);
      return { vw, vh, start: { x: 0, y: 0, s: h }, end: { x: 0, y: 0, s: h }, bars: 0.5, shift: 0 };
    }
    const portrait = vw / vh < 0.9;
    if (portrait) {
      const h = Math.min(vh * 0.32, (vw * 0.82) / aspect);
      const h2 = Math.min(vh * 0.42, (vw * 0.72) / aspect);
      return { vw, vh, start: { x: 0, y: vh * 0.16, s: h }, end: { x: 0, y: vh * 0.02, s: h2 }, bars: 0.5, shift: 0 };
    }
    const h = Math.min(vh * 0.6, (vw * 0.36) / aspect);
    const h2 = Math.min(vh * 0.64, (vw * 0.58) / aspect);
    return { vw, vh, start: { x: vw * 0.21, y: vh * 0.02, s: h }, end: { x: 0, y: 0, s: h2 }, bars: 0.5 + 0.21, shift: 0.21 };
  }, [size, layout, aspect]);

  const backdropUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntro: { value: 0 },
      uShift: { value: 0 },
      uCentre: { value: 0.5 },
      uEdgeFade: { value: layout === 'block' ? 0.22 : 0 },
      uAspect: { value: 1 },
    }),
    [layout],
  );

  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        metalness: 0,
        roughness: 0.06,
        transmission: 1,
        thickness: 1.1,
        ior: 1.5,
        envMapIntensity: 1.25,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        specularIntensity: 1,
        attenuationColor: new THREE.Color(0xffffff),
        attenuationDistance: 4,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);

  useEffect(() => {
    if (reduced || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const el = gl.domElement;
    const p = pointer.current;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      p.tx = THREE.MathUtils.clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1.5, 1.5);
      p.ty = THREE.MathUtils.clamp(-((e.clientY - r.top) / r.height) * 2 + 1, -1.5, 1.5);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [reduced, gl]);

  useFrame((state, delta) => {
    const m = mesh.current;
    const g = group.current;
    const b = backdrop.current;
    if (!m || !g || !b) return;
    const t = reduced ? 0 : state.clock.elapsedTime;
    const p = pointer.current;
    const k = 1 - Math.pow(0.9, Math.min(delta, 0.05) * 60);
    p.x += (p.tx - p.x) * k * 0.6;
    p.y += (p.ty - p.y) * k * 0.6;

    const intro = ease(clamp01(signal.intro));
    const sc = ease(clamp01(signal.scroll));
    const { start, end } = frame;

    // Placement: right of the headline → centre stage, larger.
    const s = THREE.MathUtils.lerp(start.s, end.s, sc) * (0.86 + 0.14 * intro);
    g.position.set(
      THREE.MathUtils.lerp(start.x, end.x, sc),
      THREE.MathUtils.lerp(start.y, end.y, sc) + (1 - intro) * -0.9 + Math.sin(t * 0.6) * 0.04,
      (1 - intro) * -1.5 + sc * 0.6,
    );
    g.scale.setScalar(s);

    // Turn: arrives from a three-quarter view; on scroll it swings through and squares up to camera,
    // never edge-on, so the number stays readable the whole way.
    const swing = Math.sin(sc * Math.PI);
    const spin = swing * 0.62;
    m.rotation.set(
      0.08 - swing * 0.12 + p.y * -0.16 + Math.sin(t * 0.45) * 0.03,
      -0.32 * (1 - sc) + (1 - intro) * -1.1 + spin + p.x * 0.32 + Math.sin(t * 0.3) * 0.05,
      0.02 * Math.sin(t * 0.25),
    );

    // The light sweeps across the bevels as you scroll.
    scene.environmentRotation.set(0, sc * Math.PI * 1.6 + p.x * 0.15, 0);

    // Backdrop sits far behind, sized to cover the view.
    const u = b.uniforms;
    u.uTime.value = t;
    u.uIntro.value = intro;
    u.uShift.value = layout === 'hero' ? -sc * frame.shift : (sc - 0.5) * 0.08;
    u.uCentre.value = frame.bars;
    u.uAspect.value = size.width / size.height;

    camera.position.x += ((reduced ? 0 : p.x * 0.25) - camera.position.x) * k * 0.25;
    camera.position.y += ((reduced ? 0 : p.y * 0.15) - camera.position.y) * k * 0.25;
    camera.lookAt(0, 0, 0);

    if (!first.current) {
      first.current = true;
      onFirstFrame();
    }
  });

  // Backdrop plane at z = -6, scaled to fill the frustum there.
  const bd = useMemo(() => {
    const dist = CAM_Z + 6;
    const h = 2 * dist * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * 1.12;
    return { w: h * (size.width / size.height), h };
  }, [size]);

  return (
    <>
      <StudioEnvironment />
      <mesh position={[0, 0, -6]} scale={[bd.w, bd.h, 1]}>
        <planeGeometry />
        <shaderMaterial
          ref={backdrop}
          vertexShader={backdropVertex}
          fragmentShader={backdropFragment}
          uniforms={backdropUniforms}
          depthWrite={false}
        />
      </mesh>
      <group ref={group}>
        <mesh ref={mesh} geometry={geometry} material={material} />
      </group>
      {dust > 0 && !reduced && <Dust count={dust} signal={signal} />}
    </>
  );
}

/* ---------------- quality ---------------- */

function AdaptiveQuality({ small }: { small: boolean }) {
  const { gl, setDpr } = useThree();
  const acc = useRef({ frames: 0, time: 0, done: false });
  useEffect(() => {
    gl.transmissionResolutionScale = small ? 0.5 : 0.75;
  }, [gl, small]);
  useFrame((_, delta) => {
    const a = acc.current;
    if (a.done) return;
    a.frames++;
    if (a.frames < 40) return;
    a.time += delta;
    if (a.frames >= 130) {
      a.done = true;
      if (a.time / 90 > 1 / 45) {
        setDpr(1);
        gl.transmissionResolutionScale = 0.5;
      }
    }
  });
  return null;
}

function RedrawOnShow() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const on = () => document.visibilityState === 'visible' && invalidate();
    document.addEventListener('visibilitychange', on);
    window.addEventListener('pageshow', on);
    return () => {
      document.removeEventListener('visibilitychange', on);
      window.removeEventListener('pageshow', on);
    };
  }, [invalidate]);
  return null;
}

/* ---------------- canvas ---------------- */

type Props = {
  text: string;
  signal: GlassSignal;
  layout: GlassLayout;
  active: boolean;
  reduced: boolean;
  onReady?: () => void;
};

export default function GlassCanvas({ text, signal, layout, active, reduced, onReady }: Props) {
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null);
  const [drawn, setDrawn] = useState(false);
  const [settled, setSettled] = useState(false);
  const small = window.innerWidth < 760;

  useEffect(() => {
    let alive = true;
    textGeometry(text, { italic: true, weight: 440 })
      .then((g) => alive && setGeometry(g))
      .catch(() => {
        /* geometry failed — the CSS fallback stays */
      });
    return () => {
      alive = false;
    };
  }, [text]);

  useEffect(() => {
    if (!drawn || !reduced) return;
    const t = window.setTimeout(() => setSettled(true), 1200);
    return () => window.clearTimeout(t);
  }, [drawn, reduced]);

  if (!geometry) return null;
  return (
    <Canvas
      dpr={[1, Math.min(small ? 1.5 : 1.75, window.devicePixelRatio || 1)]}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: reduced }}
      camera={{ fov: FOV, near: 0.1, far: 60, position: [0, 0, CAM_Z] }}
      frameloop={reduced ? (settled ? 'demand' : 'always') : active ? 'always' : 'never'}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
      aria-hidden="true"
    >
      <color attach="background" args={['#0a0a0a']} />
      <GlassScene
        geometry={geometry}
        signal={signal}
        layout={layout}
        reduced={reduced}
        dust={layout === 'hero' ? (small ? 180 : 420) : small ? 60 : 140}
        onFirstFrame={() => {
          setDrawn(true);
          onReady?.();
        }}
      />
      {reduced ? <RedrawOnShow /> : <AdaptiveQuality small={small} />}
    </Canvas>
  );
}
