import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { gsap } from 'gsap';

/*
 * "Through the frame" — a corridor of glossy black frames in the logo's 2.1:1
 * proportion. Lit only by a neutral RoomEnvironment so every reflection is grey.
 * Scroll progress (0→1) dollies the camera through the corridor.
 * Brief: briefs/v2-art-direction.md
 */

const FRAME_W = 4.2;
const FRAME_H = FRAME_W / 2.1; // logo frame proportion (1848 x 880)
const BORDER = 0.075;
const DEPTH = 0.14;
const SPACING = 7;

// Seeded PRNG so the composition is identical on every load.
function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function frameGeometry() {
  const w = FRAME_W / 2;
  const h = FRAME_H / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-w, -h); shape.lineTo(w, -h); shape.lineTo(w, h); shape.lineTo(-w, h); shape.lineTo(-w, -h);
  const hole = new THREE.Path();
  const iw = w - BORDER;
  const ih = h - BORDER;
  hole.moveTo(-iw, -ih); hole.lineTo(-iw, ih); hole.lineTo(iw, ih); hole.lineTo(iw, -ih); hole.lineTo(-iw, -ih);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: DEPTH, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.018, bevelSegments: 4, curveSegments: 1,
  });
  geo.center();
  return geo;
}

export function initHero3D({ canvas, reduceMotion }) {
  if (!canvas) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch {
    canvas.closest('.hero')?.classList.add('no-webgl');
    return null;
  }

  const isSmall = () => window.innerWidth < 900;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isSmall() ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;

  const scene = new THREE.Scene();
  const ink = new THREE.Color(0x0a0a0a);
  scene.background = ink;
  scene.fog = new THREE.Fog(ink, 10, 46);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
  scene.environmentIntensity = 1.15;

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 120);

  // Frames
  const rand = mulberry32(81);
  const geo = frameGeometry();
  const material = new THREE.MeshPhysicalMaterial({
    color: 0x111111, metalness: 1, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06,
  });
  const count = isSmall() ? 8 : 11;
  const frames = [];
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(geo, material);
    const spread = i === 0 ? 0 : Math.min(1, i / 3);
    mesh.position.set(
      (rand() - 0.5) * 2.4 * spread,
      (rand() - 0.5) * 1.2 * spread,
      -i * SPACING,
    );
    const s = i === 0 ? 1 : 0.8 + rand() * 0.6;
    mesh.scale.setScalar(s);
    mesh.userData = {
      baseRot: new THREE.Euler((rand() - 0.5) * 0.18 * spread, (rand() - 0.5) * 0.3 * spread, (rand() - 0.5) * 0.12 * spread),
      phase: rand() * Math.PI * 2,
    };
    mesh.rotation.copy(mesh.userData.baseRot);
    scene.add(mesh);
    frames.push(mesh);
  }

  // Dust
  const dustCount = isSmall() ? 450 : 900;
  const positions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    positions[i * 3] = (rand() - 0.5) * 16;
    positions[i * 3 + 1] = (rand() - 0.5) * 9;
    positions[i * 3 + 2] = 6 - rand() * (count * SPACING + 10);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: 0x8c8b87, size: 0.022, transparent: true, opacity: 0.7, depthWrite: false }),
  );
  scene.add(dust);

  // State
  const state = { progress: 0, eased: 0, px: 0, py: 0, tx: 0, ty: 0, baseZ: 9, visible: true, running: false };
  const endZ = -(count - 1) * SPACING - 2;

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Fit the first frame to ~62% of the viewport width (wider on phones).
    const fitWidth = w < 700 ? 0.92 : 0.62;
    const visibleWidthAt = (z) => 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * z * camera.aspect;
    state.baseZ = Math.max(7.5, FRAME_W / fitWidth / (visibleWidthAt(1)));
    camera.updateProjectionMatrix();
    if (!state.running) render(performance.now() / 1000);
  }

  function render(time) {
    state.eased += (state.progress - state.eased) * (reduceMotion ? 1 : 0.08);
    state.px += (state.tx - state.px) * 0.05;
    state.py += (state.ty - state.py) * 0.05;

    const z = THREE.MathUtils.lerp(state.baseZ, endZ, state.eased);
    camera.position.set(state.px * 0.6, state.py * 0.35, z);
    camera.lookAt(state.px * 0.15, state.py * 0.1, z - 10);
    camera.rotation.z = state.eased * 0.12; // a slow roll as you fly in

    const t = reduceMotion ? 0 : time;
    for (const f of frames) {
      const { baseRot, phase } = f.userData;
      f.rotation.x = baseRot.x + Math.sin(t * 0.35 + phase) * 0.035;
      f.rotation.y = baseRot.y + Math.cos(t * 0.3 + phase) * 0.05 + state.px * 0.04;
      f.rotation.z = baseRot.z;
    }
    // Highlights glide across the chrome as time passes and the pointer moves.
    scene.environmentRotation.y = t * 0.05 + state.px * 0.35;
    dust.rotation.z = t * 0.01;

    renderer.render(scene, camera);
  }

  const tick = (time) => render(time);

  function start() {
    if (state.running || reduceMotion) return;
    state.running = true;
    gsap.ticker.add(tick);
  }
  function stop() {
    if (!state.running) return;
    state.running = false;
    gsap.ticker.remove(tick);
  }

  // Pointer parallax (fine pointers only)
  if (!reduceMotion && window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener('pointermove', (e) => {
      state.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      state.ty = -(e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
  }

  // Only render while the hero is on screen.
  const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()), { threshold: 0 });
  io.observe(canvas.parentElement);
  new ResizeObserver(resize).observe(canvas.parentElement);
  resize();

  // Render once fonts/env are ready, then fade the canvas in.
  render(0);
  canvas.classList.add('is-ready');

  return {
    setProgress(p) {
      state.progress = p;
      if (reduceMotion) render(0);
    },
  };
}
