import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

/* ---------------- studio light rig, baked into an environment map ---------------- */

export function StudioEnvironment() {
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

