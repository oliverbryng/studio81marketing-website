import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { mulberry32, type Shape } from './shapes';

/*
 * Particle mark — thousands of points that drift like dust, pull together into a shape
 * (the real logo, or a word in Fraunces), and can morph into a second shape.
 * One draw call. Every per-point movement happens in the vertex shader; the CPU only
 * updates a handful of uniforms per frame. Monochrome: white points on ink, nothing tinted.
 *
 *   signal.form    0 → 1   dust gathers into shape A (staggered left → right, gentle arc)
 *   signal.morph   0 → 1   shape A re-forms as shape B
 *   signal.scatter 0 → 1   the shape lets go and drifts back into dust
 */

export type ParticleSignal = { form: number; morph: number; scatter: number };
export type Place = { x: number; y: number; scale: number; rot: number };
export type LayoutFn = (vw: number, vh: number, aspectA: number, aspectB: number) => { a: Place; b: Place };

const CAM_Z = 10;

const vertex = /* glsl */ `
  uniform float uTime, uForm, uMorph, uScatter, uDpr, uCamDist, uPxA, uPxB, uForce, uAspect;
  uniform vec4 uA;   // x, y, scale, rotY
  uniform vec4 uB;
  uniform vec2 uMouse;
  attribute vec2 aA;
  attribute vec2 aB;
  attribute vec3 aScatter;
  attribute vec4 aRand; // delay, size, phase, star
  varying float vAlpha;

  float ease(float t) { return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0; }

  vec3 place(vec2 s, vec4 P, float zj) {
    vec3 p = vec3(s * P.z, zj * P.z);
    float c = cos(P.w), si = sin(P.w);
    p.xz = vec2(c * p.x + si * p.z, -si * p.x + c * p.z);
    return p + vec3(P.xy, 0.0);
  }

  void main() {
    float star = aRand.w;
    float live = 1.0 - star;
    float n = aRand.z * 6.2831853;
    float zj = (aRand.y - 0.5) * 0.03;

    vec3 drift = vec3(sin(uTime * 0.21 + n), cos(uTime * 0.17 + n * 1.3), sin(uTime * 0.13 + n * 0.7));
    vec3 dust = aScatter + drift * 0.45;

    float tf = ease(clamp(uForm * 1.7 - aRand.x * 0.7, 0.0, 1.0));
    float tm = ease(clamp(uMorph * 1.6 - aRand.x * 0.6, 0.0, 1.0));
    float ts = ease(clamp(uScatter * 1.5 - (1.0 - aRand.x) * 0.5, 0.0, 1.0));

    vec3 shape = mix(place(aA, uA, zj), place(aB, uB, zj), tm);
    shape.z += sin(tm * 3.14159) * (0.5 + aRand.y * 1.8);   // morph travels on an arc toward the viewer
    shape += drift * 0.004;                                    // formed shapes still breathe

    float held = tf * (1.0 - ts) * live;
    vec3 p = mix(dust, shape, held);
    p.z += sin(tf * 3.14159) * (0.8 + aRand.y * 2.2) * live;  // gathering arc

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec4 clip = projectionMatrix * mv;

    // Pointer pushes the formed points aside, in screen space.
    vec2 ndc = clip.xy / clip.w;
    vec2 d = ndc - uMouse;
    d.x *= uAspect;
    float dist = length(d);
    float f = smoothstep(0.2, 0.0, dist) * uForce * held;
    ndc += (d / max(dist, 1e-4)) * f * 0.055 / vec2(uAspect, 1.0);
    clip.xy = ndc * clip.w;
    gl_Position = clip;

    float depth = max(0.1, -mv.z);
    float persp = uCamDist / depth;
    float px = mix(uPxA, uPxB, tm);
    float base = mix(1.1 + aRand.y * 1.3, px * (0.8 + aRand.y * 0.4), held);
    gl_PointSize = min(base * persp * uDpr * (1.0 + f * 0.8), 40.0);

    float tw = 0.6 + 0.4 * sin(uTime * (1.0 + aRand.y * 1.6) + n);
    float a = mix(0.16 + 0.22 * tw, 0.92, held);
    a *= mix(1.0, 0.7 * tw, star);
    a *= smoothstep(52.0, 14.0, depth);   // far dust fades into the ink
    a *= smoothstep(0.6, 2.6, depth);     // nothing flares right at the lens
    vAlpha = a;
  }
`;

const fragment = /* glsl */ `
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.16, d) * vAlpha;
    if (a < 0.004) discard;
    gl_FragColor = vec4(vec3(1.0), a);
  }
`;

type Props = {
  shapes: [Shape, Shape];
  stars: number;
  signal: ParticleSignal;
  layout: LayoutFn;
  reduced: boolean;
  onFirstFrame?: () => void;
};

export function ParticleScene({ shapes, stars, signal, layout, reduced, onFirstFrame }: Props) {
  const { size, camera, gl } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const mat = useRef<THREE.ShaderMaterial>(null);
  const pointer = useRef({ x: 0, y: 0, tx: 5, ty: 5, force: 0, tforce: 0 });
  const first = useRef(false);

  const geometry = useMemo(() => {
    const [A, B] = shapes;
    const n = A.points.length / 2;
    const total = n + stars;
    const rand = mulberry32(8181);
    const aA = new Float32Array(total * 2);
    const aB = new Float32Array(total * 2);
    const aScatter = new Float32Array(total * 3);
    const aRand = new Float32Array(total * 4);
    aA.set(A.points);
    aB.set(B.points);
    for (let i = 0; i < total; i++) {
      const isStar = i >= n;
      aScatter[i * 3] = (rand() - 0.5) * (isStar ? 34 : 26);
      aScatter[i * 3 + 1] = (rand() - 0.5) * (isStar ? 20 : 15);
      aScatter[i * 3 + 2] = isStar ? -36 + rand() * 40 : -26 + rand() * 30;
      const ax = isStar ? 0 : A.points[i * 2] + 0.5;
      aRand[i * 4] = isStar ? 0 : Math.min(1, ax * 0.7 + rand() * 0.3);
      aRand[i * 4 + 1] = rand();
      aRand[i * 4 + 2] = rand();
      aRand[i * 4 + 3] = isStar ? 1 : 0;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(total * 3), 3));
    g.setAttribute('aA', new THREE.BufferAttribute(aA, 2));
    g.setAttribute('aB', new THREE.BufferAttribute(aB, 2));
    g.setAttribute('aScatter', new THREE.BufferAttribute(aScatter, 3));
    g.setAttribute('aRand', new THREE.BufferAttribute(aRand, 4));
    return g;
  }, [shapes, stars]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uForm: { value: 0 },
      uMorph: { value: 0 },
      uScatter: { value: 0 },
      uDpr: { value: 1 },
      uCamDist: { value: CAM_Z },
      uPxA: { value: 2 },
      uPxB: { value: 2 },
      uForce: { value: 0 },
      uAspect: { value: 1 },
      uA: { value: new THREE.Vector4() },
      uB: { value: new THREE.Vector4() },
      uMouse: { value: new THREE.Vector2(5, 5) },
    }),
    [],
  );

  // Layout in world units at the focus plane (z = 0).
  const placed = useMemo(() => {
    const vh = 2 * CAM_Z * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const vw = vh * (size.width / size.height);
    const l = layout(vw, vh, shapes[0].aspect, shapes[1].aspect);
    const pxPerUnit = size.height / vh;
    const px = (s: Shape, p: Place) => THREE.MathUtils.clamp(s.step * p.scale * pxPerUnit * 1.3, 1.6, 7);
    return { ...l, pxA: px(shapes[0], l.a), pxB: px(shapes[1], l.b) };
  }, [size, cam.fov, layout, shapes]);

  useEffect(() => {
    if (reduced || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const p = pointer.current;
    const el = gl.domElement;
    const move = (e: PointerEvent) => {
      // NDC relative to this canvas (the hero fills the screen; inner-page marks don't).
      const r = el.getBoundingClientRect();
      p.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
      p.ty = -((e.clientY - r.top) / r.height) * 2 + 1;
      p.tforce = Math.abs(p.tx) < 1.4 && Math.abs(p.ty) < 1.4 ? 1 : 0;
    };
    const leave = () => (p.tforce = 0);
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, [reduced, gl]);

  useFrame((state, delta) => {
    const m = mat.current;
    if (!m) return;
    const u = m.uniforms;
    const p = pointer.current;
    const k = 1 - Math.pow(0.88, Math.min(delta, 0.05) * 60);
    p.x += (p.tx - p.x) * k;
    p.y += (p.ty - p.y) * k;
    p.force += (p.tforce - p.force) * k * 0.5;

    u.uTime.value = reduced ? 0 : state.clock.elapsedTime;
    u.uForm.value = signal.form;
    u.uMorph.value = signal.morph;
    u.uScatter.value = signal.scatter;
    u.uDpr.value = gl.getPixelRatio();
    u.uAspect.value = size.width / size.height;
    u.uPxA.value = placed.pxA;
    u.uPxB.value = placed.pxB;
    u.uForce.value = p.force;
    (u.uMouse.value as THREE.Vector2).set(p.x, p.y);
    const sway = reduced ? 0 : p.x * 0.14 * p.force;
    (u.uA.value as THREE.Vector4).set(placed.a.x, placed.a.y, placed.a.scale, placed.a.rot + sway);
    (u.uB.value as THREE.Vector4).set(placed.b.x, placed.b.y, placed.b.scale, placed.b.rot + sway);

    // A slow camera drift toward the pointer gives the dust real depth.
    cam.position.x += ((reduced ? 0 : p.x * 0.35 * p.force) - cam.position.x) * k * 0.3;
    cam.position.y += ((reduced ? 0 : p.y * 0.2 * p.force) - cam.position.y) * k * 0.3;
    cam.lookAt(0, 0, 0);

    if (!first.current) {
      first.current = true;
      onFirstFrame?.();
    }
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={mat}
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        depthTest={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}

export { CAM_Z };
