import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { concreteTexture } from './nature';
import {
  billboardTexture,
  browserTexture,
  labelMaskTexture,
  phoneTexture,
  newsletterTexture,
  posterTexture,
  radialTexture,
} from './screens';

/*
 * The hero's subject and the work that grows around it.
 *  - a frosted glass bottle with a faceted gold cap on a low polished concrete plinth,
 *    with a placeholder label that can be "drawn" on (uReveal 0 → 1)
 *  - thin glass screens that rise out of the meadow: ad posters, a billboard, a web page, a phone
 *  - a field of distant screens that light up for the last step
 *
 * Layers: 0 = everything the pool reflects, 2 = the real (transmissive) glass, seen by the main
 * camera only, 3 = a cheap stand-in bottle seen by the reflection only.
 */

export const PLINTH_H = 0.4;
export const PLINTH_W = 1.9;
export const BOTTLE_CENTER = new THREE.Vector3(0, PLINTH_H + 0.95, 0);

// a flacon: thick rounded-rectangle glass block, short neck, faceted gold cap
const FLACON = { w: 1.0, d: 0.6, r: 0.15, h: 1.5, bevel: 0.06 };
const TOP = FLACON.h + FLACON.bevel * 2; // top of the glass
const FRONT = FLACON.d / 2 + FLACON.bevel * 0.85; // front face (z)

function flaconGeometry() {
  const { w, d, r, h, bevel } = FLACON;
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -d / 2);
  s.lineTo(w / 2 - r, -d / 2);
  s.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);
  s.lineTo(w / 2, d / 2 - r);
  s.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2);
  s.lineTo(-w / 2 + r, d / 2);
  s.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r);
  s.lineTo(-w / 2, -d / 2 + r);
  s.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
  let g: THREE.BufferGeometry = new THREE.ExtrudeGeometry(s, {
    depth: h,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 8,
    curveSegments: 14,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, bevel, 0);
  // smooth the bevels (extrude output is flat-shaded)
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-4);
  g.computeVertexNormals();
  return g;
}

const CAP: [number, number][] = [
  [0, TOP + 0.1],
  [0.25, TOP + 0.1],
  [0.262, TOP + 0.115],
  [0.266, TOP + 0.15],
  [0.266, TOP + 0.6],
  [0.258, TOP + 0.63],
  [0.22, TOP + 0.65],
  [0, TOP + 0.655],
];

const lathe = (pts: [number, number][], seg: number) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

export type Product = {
  group: THREE.Group;
  glass: THREE.MeshPhysicalMaterial;
  proxy: THREE.MeshStandardMaterial;
  reveal: { value: number };
  halo: THREE.Sprite;
  glow: THREE.PointLight;
  dispose: () => void;
};

export function buildProduct(): Product {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(x: T) => (disposables.push(x), x);

  // plinth: low block of polished concrete
  const cTex = keep(concreteTexture({ base: '#d8d1c6', size: 1024, grain: 10 }));
  const plinthMat = keep(
    new THREE.MeshPhysicalMaterial({
      map: cTex,
      bumpMap: cTex,
      bumpScale: 0.25,
      color: '#f0eae1',
      roughness: 0.34,
      clearcoat: 0.65,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.1,
    }),
  );
  const plinth = new THREE.Mesh(keep(new RoundedBoxGeometry(PLINTH_W, PLINTH_H, PLINTH_W, 4, 0.022)), plinthMat);
  plinth.position.y = PLINTH_H / 2;
  plinth.castShadow = plinth.receiveShadow = true;
  group.add(plinth);

  const bottle = new THREE.Group();
  bottle.position.y = PLINTH_H;
  group.add(bottle);

  // frosted glass: blurred refraction underneath a glossy clear coat
  const bodyGeo = keep(flaconGeometry());
  const glass = keep(
    new THREE.MeshPhysicalMaterial({
      color: '#fdfbf7',
      roughness: 0.17,
      metalness: 0,
      transmission: 1,
      thickness: 0.9,
      ior: 1.5,
      attenuationColor: new THREE.Color('#f1e2c9'),
      attenuationDistance: 3,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      specularIntensity: 1,
      envMapIntensity: 1.5,
      emissive: new THREE.Color('#ffcf8f'),
      emissiveIntensity: 0,
    }),
  );
  const body = new THREE.Mesh(bodyGeo, glass);
  body.layers.set(2);
  body.castShadow = true;
  bottle.add(body);

  // what the pool sees instead (no second transmission pass for the reflection)
  const proxyMat = keep(
    new THREE.MeshStandardMaterial({ color: '#e9e2d8', roughness: 0.32, transparent: true, opacity: 0.94, emissive: '#ffcf8f', emissiveIntensity: 0 }),
  );
  const proxy = new THREE.Mesh(bodyGeo, proxyMat);
  proxy.layers.set(3);
  bottle.add(proxy);

  // short glass neck
  const neck = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.15, 0.17, 0.12, 48)), glass);
  neck.position.y = TOP + 0.05;
  neck.layers.set(2);
  bottle.add(neck);

  // faceted gold cap and a thin collar
  const gold = keep(new THREE.MeshStandardMaterial({ color: '#d9b170', metalness: 1, roughness: 0.2, envMapIntensity: 1.6, flatShading: true }));
  const cap = new THREE.Mesh(keep(lathe(CAP, 16)), gold);
  cap.castShadow = true;
  bottle.add(cap);
  const goldSmooth = keep(new THREE.MeshStandardMaterial({ color: '#d4ab69', metalness: 1, roughness: 0.16, envMapIntensity: 1.6 }));
  const collar = new THREE.Mesh(keep(new THREE.TorusGeometry(0.258, 0.012, 12, 64)), goldSmooth);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = TOP + 0.12;
  bottle.add(collar);

  // the label, drawn on by the shader
  const reveal = { value: 0 };
  const labelMat = keep(
    new THREE.MeshStandardMaterial({ map: keep(labelMaskTexture()), transparent: true, roughness: 0.62, side: THREE.FrontSide }),
  );
  labelMat.onBeforeCompile = (sh) => {
    sh.uniforms.uReveal = reveal;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uReveal;')
      .replace(
        '#include <map_fragment>',
        /* glsl */ `
        vec4 L = texture2D( map, vMapUv );
        float r = uReveal;
        float paper = L.r * smoothstep( 0.0, 0.22, r );
        float trace = smoothstep( 0.0, 0.04, ( r - 0.12 ) / 0.5 * 1.08 - vMapUv.x );
        float fill = smoothstep( 0.62, 0.97, r );
        // linear colours: warm paper, gold tracing, deep brown ink
        vec3 col = vec3( 0.84, 0.78, 0.68 );
        col = mix( col, vec3( 0.42, 0.25, 0.07 ), L.g * trace * ( 1.0 - fill ) );
        col = mix( col, vec3( 0.022, 0.014, 0.009 ), L.b * fill );
        diffuseColor.rgb = col;
        diffuseColor.a *= paper;
        `,
      );
  };
  labelMat.customProgramCacheKey = () => 'label-v2';
  const label = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.72, 0.565)), labelMat);
  label.position.set(0, 0.78, FRONT + 0.003);
  bottle.add(label);

  // contact shadows: bottle on plinth, plinth in the grass
  const shTex = keep(radialTexture('rgba(38,26,16,0.6)', 'rgba(38,26,16,0.22)'));
  const decalMat = keep(new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, toneMapped: false }));
  const decal = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.7, 1.7)), decalMat);
  decal.rotation.x = -Math.PI / 2;
  decal.scale.set(1.15, 0.8, 1);
  decal.position.y = PLINTH_H + 0.002;
  group.add(decal);
  const ground = new THREE.Mesh(keep(new THREE.PlaneGeometry(4.2, 4.2)), decalMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0.006;
  group.add(ground);

  // the glow for the last step
  const halo = new THREE.Sprite(
    keep(
      new THREE.SpriteMaterial({
        map: keep(radialTexture('rgba(255,200,120,0.8)', 'rgba(255,170,90,0.18)')),
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity: 0,
      }),
    ),
  );
  halo.position.set(0, PLINTH_H + 1.0, -0.4);
  halo.scale.set(3.2, 3.8, 1);
  group.add(halo);
  const glow = new THREE.PointLight('#ffc27a', 0, 7, 2);
  glow.position.set(0, PLINTH_H + 0.9, 1.25);
  group.add(glow);

  return { group, glass, proxy: proxyMat, reveal, halo, glow, dispose: () => disposables.forEach((d) => d.dispose()) };
}

/* ---------------- screens ---------------- */

export type Screen = {
  obj: THREE.Group;
  base: THREE.Vector3;
  height: number;
  face: THREE.MeshStandardMaterial;
};

function screenMesh(map: THREE.Texture, w: number, h: number, frameMat: THREE.Material, radius = 0.018, depth = 0.04) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new RoundedBoxGeometry(w + 0.07, h + 0.07, depth, 3, radius), frameMat);
  frame.castShadow = true;
  g.add(frame);
  const face = new THREE.MeshStandardMaterial({ color: '#050505', emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.95, roughness: 0.1, metalness: 0 });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), face);
  plane.position.z = depth / 2 + 0.001;
  g.add(plane);
  return { g, face };
}

export type Screens = {
  group: THREE.Group;
  ads: Screen[];
  web: Screen[];
  /** the phone face and its two pictures, so a shot can show the newsletter instead of the post */
  phone: { face: THREE.MeshStandardMaterial; post: THREE.Texture; mail: THREE.Texture };
  field: { meshes: THREE.InstancedMesh[]; items: { mesh: number; index: number; pos: THREE.Vector3; rotY: number; w: number; h: number; delay: number }[]; face: THREE.MeshStandardMaterial[] };
  dispose: () => void;
};

/** Deterministic random so the "photographs" and the live scene agree. */
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

export function buildScreens(fieldCount: number): Screens {
  const group = new THREE.Group();
  const tex = {
    dark: posterTexture('dark'),
    light: posterTexture('light'),
    board: billboardTexture(),
    web: browserTexture(),
    phone: phoneTexture(),
    mail: newsletterTexture(),
  };
  const frameMat = new THREE.MeshStandardMaterial({ color: '#211d1a', metalness: 0.55, roughness: 0.32 });
  const legMat = new THREE.MeshStandardMaterial({ color: '#2a2521', metalness: 0.5, roughness: 0.4 });

  const add = (s: { g: THREE.Group; face: THREE.MeshStandardMaterial }, x: number, z: number, lift: number, h: number, rotY: number): Screen => {
    s.g.rotation.y = rotY;
    group.add(s.g);
    return { obj: s.g, base: new THREE.Vector3(x, lift + h / 2, z), height: h + lift, face: s.face };
  };

  const ads: Screen[] = [];
  ads.push(add(screenMesh(tex.dark, 1.25, 1.8, frameMat), -3.5, -1.5, 0.06, 1.8, 0.42));
  ads.push(add(screenMesh(tex.light, 1.12, 1.61, frameMat), 3.25, -1.9, 0.06, 1.61, -0.46));
  {
    // billboard on two slim legs, further back
    const s = screenMesh(tex.board, 3.2, 1.28, frameMat, 0.02, 0.06);
    for (const x of [-1.05, 1.05]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.0, 0.06), legMat);
      leg.position.set(x, -0.64 - 0.5, -0.02);
      leg.castShadow = true;
      s.g.add(leg);
    }
    ads.push(add(s, -0.5, -5.2, 1.0, 1.28, 0.06));
  }
  ads.push(add(screenMesh(tex.dark, 1.25, 1.8, frameMat), 5.7, -4.6, 0.06, 1.8, -0.34));

  const web: Screen[] = [];
  web.push(add(screenMesh(tex.web, 2.3, 1.48, frameMat), -2.35, 0.55, 0.32, 1.48, 0.5));
  {
    const s = screenMesh(tex.phone, 0.72, 1.52, frameMat, 0.08, 0.07);
    s.g.rotation.x = -0.06;
    web.push(add(s, 1.95, 0.75, 0.34, 1.52, -0.42));
  }
  const phone = { face: web[1].face, post: tex.phone, mail: tex.mail };
  for (const s of [...ads, ...web]) s.obj.position.set(s.base.x, -s.height - 0.5, s.base.z);

  // the field: many more screens across the meadow for "growth"
  const rand = rng(81);
  const kinds = [
    { map: tex.dark, w: 1.25, h: 1.8 },
    { map: tex.light, w: 1.25, h: 1.8 },
    { map: tex.board, w: 3.2, h: 1.28 },
  ];
  const faceMats = kinds.map((k) => new THREE.MeshStandardMaterial({ color: '#050505', emissive: '#ffffff', emissiveMap: k.map, emissiveIntensity: 0, roughness: 0.15 }));
  const unit = new THREE.PlaneGeometry(1, 1);
  const items: Screens['field']['items'] = [];
  const perKind = [0, 0, 0];
  for (let i = 0; i < fieldCount; i++) {
    const z = -7 - rand() * 20;
    const spread = 5 + -z * 0.85;
    let x = (rand() * 2 - 1) * spread;
    if (Math.abs(x) < 2.2) x += Math.sign(x || 1) * 2.2;
    const kind = rand() < 0.25 ? 2 : rand() < 0.5 ? 0 : 1;
    const s = 0.9 + rand() * 0.9;
    items.push({
      mesh: kind,
      index: perKind[kind]++,
      pos: new THREE.Vector3(x, 0, z),
      rotY: -Math.atan2(x, 14 - z) * 0.8 + (rand() - 0.5) * 0.3,
      w: kinds[kind].w * s,
      h: kinds[kind].h * s,
      delay: rand() * 0.55,
    });
  }
  const meshes = kinds.map((_, k) => {
    const m = new THREE.InstancedMesh(unit, faceMats[k], Math.max(1, perKind[k]));
    m.frustumCulled = false;
    m.count = perKind[k];
    group.add(m);
    return m;
  });
  // dark backs, so the screens read as objects from any angle
  const backMat = new THREE.MeshStandardMaterial({ color: '#211d1a', metalness: 0.5, roughness: 0.35, side: THREE.BackSide });
  const backs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.06, 1.04), backMat, Math.max(1, fieldCount));
  backs.frustumCulled = false;
  group.add(backs);
  meshes.push(backs);

  return {
    group,
    ads,
    web,
    phone,
    field: { meshes, items, face: faceMats },
    dispose: () => {
      Object.values(tex).forEach((t) => t.dispose());
      group.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
    },
  };
}

const ease = (t: number) => 1 - Math.pow(1 - THREE.MathUtils.clamp(t, 0, 1), 3);

/** Move a screen up out of the grass: r = 0 hidden below ground, 1 standing. */
export function rise(s: Screen, r: number, squeeze: number) {
  const e = ease(r);
  s.obj.position.set(s.base.x * squeeze, s.base.y - (1 - e) * (s.height + 0.6), s.base.z * (0.75 + squeeze * 0.25));
  s.obj.visible = r > 0.001;
}

const _o = new THREE.Object3D();

/** The distant field: each screen rises then lights up, staggered. */
export function riseField(f: Screens['field'], t: number, squeeze: number) {
  const backs = f.meshes[f.meshes.length - 1];
  f.items.forEach((it, i) => {
    const r = ease((t - it.delay) / 0.4);
    _o.position.set(it.pos.x * squeeze, it.h / 2 + 0.05 - (1 - r) * (it.h + 0.5), it.pos.z);
    _o.rotation.set(0, it.rotY, 0);
    _o.scale.set(it.w, it.h, 1);
    _o.updateMatrix();
    f.meshes[it.mesh].setMatrixAt(it.index, _o.matrix);
    _o.scale.set(it.w, it.h, 1);
    _o.translateZ(-0.01);
    _o.updateMatrix();
    backs.setMatrixAt(i, _o.matrix);
  });
  f.meshes.forEach((m) => (m.instanceMatrix.needsUpdate = true));
  backs.count = t > 0 ? f.items.length : 0;
  f.meshes.forEach((m, k) => k < 3 && (m.visible = t > 0));
}
