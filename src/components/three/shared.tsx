import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';

export const FRAME_W = 4.2;
export const FRAME_H = FRAME_W / 2.1; // logo frame proportion (artwork bbox 1848 x 880)
export const BORDER = 0.075;
export const DEPTH = 0.14;
export const SPACING = 7;
export const LOGO_W = 3.4;
export const LOGO_H = LOGO_W * (667 / 1400);

export function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function frameGeometry() {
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

export const smooth = (a: number, b: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Neutral studio light — white rectangles and a ring, nothing tinted (MOTION.md: no colour, even in 3D). */
export function StudioLight() {
  return (
    <Environment frames={1} resolution={256} environmentIntensity={1.1}>
      <Lightformer form='rect' intensity={3} scale={[14, 1.2, 1]} position={[0, 5, -4]} rotation-x={Math.PI / 2} />
      <Lightformer form='rect' intensity={1.6} scale={[1.2, 12, 1]} position={[-7, 0, -2]} rotation-y={Math.PI / 2} />
      <Lightformer form='rect' intensity={1.6} scale={[1.2, 12, 1]} position={[7, 0, -2]} rotation-y={-Math.PI / 2} />
      <Lightformer form='rect' intensity={0.8} scale={[14, 1, 1]} position={[0, -5, -4]} rotation-x={-Math.PI / 2} />
      <Lightformer form='ring' intensity={2.2} scale={3.5} position={[0, 0, 9]} />
      <Lightformer form='rect' intensity={0.6} scale={[20, 10, 1]} position={[0, 0, -20]} />
    </Environment>
  );
}
