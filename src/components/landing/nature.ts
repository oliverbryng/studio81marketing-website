import * as THREE from 'three';

/*
 * Shared materials for the landing scenes: concrete, grass blades and wildflowers.
 * Grass and flowers bend in a world-space wind (slow travelling gusts + flutter),
 * so a whole field moves together like a real one.
 */

export type TimeUniform = { value: number };

/* ---------------- concrete ---------------- */

export function concreteTexture({ base = '#dcd8d1', seams = 0, size = 512, grain = 14 } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  [6, 14, 34, 90].forEach((n, o) => {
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
    g.globalAlpha = [0.16, 0.1, 0.06, 0.05][o];
    g.globalCompositeOperation = 'overlay';
    g.drawImage(t, 0, 0, size, size);
  });
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  // tiny pores
  for (let i = 0; i < size * 1.4; i++) {
    g.fillStyle = `rgba(40,34,28,${0.08 + Math.random() * 0.14})`;
    const r = Math.random() * 1.3 + 0.3;
    g.beginPath();
    g.arc(Math.random() * size, Math.random() * size, r, 0, Math.PI * 2);
    g.fill();
  }
  const img = g.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * grain;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
  if (seams > 0) {
    g.strokeStyle = 'rgba(70,60,50,0.42)';
    g.lineWidth = 1.6;
    const step = size / seams;
    for (let i = 0; i <= seams; i++) {
      g.beginPath();
      g.moveTo(i * step, 0);
      g.lineTo(i * step, size);
      g.moveTo(0, i * step);
      g.lineTo(size, i * step);
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------------- wind ---------------- */

const WIND_COMMON = /* glsl */ `
uniform float uTime;
uniform float uGround;
uniform float uWind;
varying float vH;
float w_hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float w_noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(w_hash(i), w_hash(i + vec2(1.0, 0.0)), u.x), mix(w_hash(i + vec2(0.0, 1.0)), w_hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
`;

// Replaces three's project_vertex: instance → world, bend in world space, then view/projection.
const WIND_PROJECT = /* glsl */ `
vec4 lp = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  lp = instanceMatrix * lp;
#endif
// bend by height above the ground the blade grows from (local space), sway in world space
float hy = max(lp.y - uGround, 0.0);
vec4 wp = modelMatrix * lp;
vec2 root = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
float gust = w_noise(root * 0.11 + vec2(uTime * 0.42, uTime * 0.17));
float flutter = sin(uTime * 2.6 + root.x * 1.7 + root.y * 1.1);
float lean = (0.25 + gust * 1.05 + flutter * 0.12) * uWind;
float bend = hy * hy;
wp.x += lean * 0.34 * bend;
wp.z += lean * 0.12 * bend + flutter * 0.03 * bend;
wp.y -= lean * lean * 0.05 * bend;
vec4 mvPosition = viewMatrix * wp;
gl_Position = projectionMatrix * mvPosition;
`;

export function windUniforms(time: TimeUniform, ground = 0, wind = 1) {
  return { uTime: time, uGround: { value: ground }, uWind: { value: wind } };
}

/** Thin tapered blade, 1 unit tall, root at the origin. */
export function bladeGeometry(segments = 4, width = 0.075) {
  const g = new THREE.PlaneGeometry(width, 1, 1, segments);
  g.translate(0, 0.5, 0);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setX(i, p.getX(i) * Math.pow(1 - y, 0.85));
    p.setZ(i, y * y * 0.16);
  }
  g.computeVertexNormals();
  return g;
}

export function grassMaterial(uniforms: ReturnType<typeof windUniforms>) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${WIND_COMMON}`)
      .replace(
        '#include <beginnormal_vertex>',
        // round the flat blade: normals lean toward "up", which reads as soft, lit grass
        '#include <beginnormal_vertex>\nobjectNormal = normalize(mix(objectNormal, vec3(0.0, 1.0, 0.0), 0.6));',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;')
      .replace('#include <project_vertex>', WIND_PROJECT);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vH;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.28, 1.12, smoothstep(0.0, 1.0, vH));')
      .replace(
        '#include <emissivemap_fragment>',
        // a little light through the tips (sunlit, translucent)
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vH * vH * 0.22;',
      );
  };
  m.customProgramCacheKey = () => 'grass-v2';
  return m;
}

export function flowerMaterial(uniforms: ReturnType<typeof windUniforms>) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, emissive: '#fff3df', emissiveIntensity: 0.04 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${WIND_COMMON}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = 1.0;')
      .replace('#include <project_vertex>', WIND_PROJECT);
  };
  m.customProgramCacheKey = () => 'flower-v2';
  return m;
}

/* ---------------- scattering ---------------- */

export type Scatter = {
  count: number;
  /** returns [x, z] or null to reject */
  place: () => [number, number] | null;
  height: (x: number, z: number) => number;
  ground?: number;
};

const C_DARK = new THREE.Color('#3e4526');
const C_MID = new THREE.Color('#717438');
const C_GOLD = new THREE.Color('#b8a45c');
const C_DRY = new THREE.Color('#cdbb85');

/** Fill an InstancedMesh of blades. Patchy colour (green → gold) by a low-frequency field. */
export function scatterGrass(mesh: THREE.InstancedMesh, s: Scatter) {
  const o = new THREE.Object3D();
  const col = new THREE.Color();
  let n = 0;
  let guard = 0;
  while (n < s.count && guard++ < s.count * 6) {
    const p = s.place();
    if (!p) continue;
    const [x, z] = p;
    const h = s.height(x, z);
    o.position.set(x, s.ground ?? 0, z);
    o.rotation.set((Math.random() - 0.5) * 0.25, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.35);
    o.scale.set(0.8 + Math.random() * 1.1, h, 1);
    o.updateMatrix();
    mesh.setMatrixAt(n, o.matrix);
    const patch = 0.5 + 0.5 * Math.sin(x * 0.37 + Math.cos(z * 0.53) * 2.1) * Math.cos(z * 0.29 - x * 0.11);
    const r = Math.random();
    col.copy(C_DARK).lerp(C_MID, Math.min(1, r * 1.4)).lerp(patch > 0.62 ? C_GOLD : C_MID, patch * 0.7);
    if (Math.random() < 0.07) col.lerp(C_DRY, 0.7);
    mesh.setColorAt(n, col);
    n++;
  }
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
}

const FLOWER_COLS = ['#f6f1e6', '#f2e7c9', '#efe2b0', '#e9d7d0', '#f7f3ee'].map((c) => new THREE.Color(c));

export function scatterFlowers(mesh: THREE.InstancedMesh, s: Scatter) {
  const o = new THREE.Object3D();
  let n = 0;
  let guard = 0;
  while (n < s.count && guard++ < s.count * 6) {
    const p = s.place();
    if (!p) continue;
    const [x, z] = p;
    const h = s.height(x, z) * (0.9 + Math.random() * 0.35);
    o.position.set(x, (s.ground ?? 0) + h, z);
    o.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    const k = 0.014 + Math.random() * 0.012;
    o.scale.set(k, k * 0.7, k);
    o.updateMatrix();
    mesh.setMatrixAt(n, o.matrix);
    mesh.setColorAt(n, FLOWER_COLS[(Math.random() * FLOWER_COLS.length) | 0]);
    n++;
  }
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
}

/* ---------------- sky ---------------- */

export function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color('#9fb6c4') },
      uMid: { value: new THREE.Color('#e6e2d9') },
      uLow: { value: new THREE.Color('#f7dcb8') },
      uSun: { value: new THREE.Vector3(-0.55, 0.16, -0.82).normalize() },
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform vec3 uTop, uMid, uLow, uSun; varying vec3 vP;
      void main(){
        float h = vP.y;
        vec3 c = mix(uLow, uMid, smoothstep(-0.03, 0.14, h));
        c = mix(c, uTop, smoothstep(0.14, 0.75, h));
        float s = max(dot(normalize(vP), uSun), 0.0);
        c += vec3(1.0, 0.82, 0.6) * (pow(s, 8.0) * 0.35 + pow(s, 120.0) * 2.5);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
}
