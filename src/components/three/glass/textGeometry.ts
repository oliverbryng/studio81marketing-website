import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/*
 * Solid 3D type from the site's own display face, with no font-conversion step:
 * the word is drawn to a canvas in Fraunces, its outline is traced with marching squares
 * (sub-pixel, from the anti-aliased edge), simplified, and extruded with a bevel.
 * The result is normalised: 1 unit tall, centred on the origin.
 */

type Opts = { italic?: boolean; weight?: number; depth?: number; bevel?: number };

const cache = new Map<string, Promise<THREE.BufferGeometry>>();

export function textGeometry(text: string, opts: Opts = {}) {
  const key = JSON.stringify([text, opts]);
  let p = cache.get(key);
  if (!p) {
    p = build(text, opts);
    cache.set(key, p);
  }
  return p;
}

async function build(text: string, { italic = true, weight = 420, depth = 0.22, bevel = 0.035 }: Opts) {
  const size = 360;
  const font = `${italic ? 'italic ' : ''}${weight} ${size}px "Fraunces Variable", Georgia, serif`;
  try {
    await document.fonts.load(font, text);
  } catch {
    /* fall back to the serif stack */
  }
  const probe = document.createElement('canvas').getContext('2d')!;
  probe.font = font;
  const m = probe.measureText(text);
  const pad = Math.ceil(size * 0.2);
  const w = Math.ceil(m.width + pad * 2);
  const h = Math.ceil(size * 1.4);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.font = font;
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, pad, h / 2);
  const alpha = ctx.getImageData(0, 0, w, h).data;
  const field = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) field[i] = alpha[i * 4 + 3];

  const loops = trace(field, w, h, 128).map((l) => simplify(l, 0.45)).filter((l) => l.length >= 6);
  const shapes = toShapes(loops);

  let geo: THREE.BufferGeometry = new THREE.ExtrudeGeometry(shapes, {
    depth: depth * size,
    bevelEnabled: true,
    bevelThickness: bevel * size,
    bevelSize: bevel * size * 0.55,
    bevelSegments: 5,
    curveSegments: 1,
  });
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const c = new THREE.Vector3();
  bb.getCenter(c);
  const scale = 1 / (bb.max.y - bb.min.y);
  geo.translate(-c.x, -c.y, -c.z);
  geo.scale(scale, scale, scale);
  // Smooth the curved walls but keep the crisp edge where the bevel meets the face.
  geo.deleteAttribute('uv');
  geo.deleteAttribute('normal');
  geo = toCreasedNormals(geo, Math.PI / 5);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/* ---------------- marching squares → closed loops ---------------- */

// Segments per case, as pairs of cell edges: 0 top, 1 right, 2 bottom, 3 left.
// Corner bits: TL 8, TR 4, BR 2, BL 1.
const CASES: number[][] = [
  [], [3, 2], [2, 1], [3, 1], [0, 1], [], [0, 2], [0, 3],
  [0, 3], [0, 2], [], [0, 1], [3, 1], [2, 1], [3, 2], [],
];

function trace(f: Float32Array, w: number, h: number, thr: number): THREE.Vector2[][] {
  const W = w + 1;
  const edgeId = (x: number, y: number, e: number) =>
    e === 0 ? (y * W + x) * 2 : e === 2 ? ((y + 1) * W + x) * 2 : e === 3 ? (y * W + x) * 2 + 1 : (y * W + x + 1) * 2 + 1;
  const adj = new Map<number, number[]>();
  const link = (a: number, b: number) => {
    (adj.get(a) ?? adj.set(a, []).get(a)!).push(b);
    (adj.get(b) ?? adj.set(b, []).get(b)!).push(a);
  };
  const v = (x: number, y: number) => f[y * w + x];

  for (let y = 0; y < h - 1; y++) {
    for (let x = 0; x < w - 1; x++) {
      const tl = v(x, y) > thr ? 8 : 0;
      const tr = v(x + 1, y) > thr ? 4 : 0;
      const br = v(x + 1, y + 1) > thr ? 2 : 0;
      const bl = v(x, y + 1) > thr ? 1 : 0;
      const idx = tl | tr | br | bl;
      if (idx === 0 || idx === 15) continue;
      if (idx === 5 || idx === 10) {
        const centre = (v(x, y) + v(x + 1, y) + v(x + 1, y + 1) + v(x, y + 1)) / 4 > thr;
        const pairs = (idx === 5) === centre ? [[0, 3], [2, 1]] : [[0, 1], [3, 2]];
        for (const [a, b] of pairs) link(edgeId(x, y, a), edgeId(x, y, b));
        continue;
      }
      const [a, b] = CASES[idx];
      link(edgeId(x, y, a), edgeId(x, y, b));
    }
  }

  // Edge id → sub-pixel point on that edge.
  const point = (id: number) => {
    const vert = id & 1;
    const k = id >> 1;
    const x = k % W;
    const y = (k - x) / W;
    const a = v(x, y);
    const b = vert ? v(x, y + 1) : v(x + 1, y);
    const t = Math.min(1, Math.max(0, (thr - a) / (b - a || 1)));
    return vert ? new THREE.Vector2(x, y + t) : new THREE.Vector2(x + t, y);
  };

  const seen = new Set<number>();
  const loops: THREE.Vector2[][] = [];
  for (const start of adj.keys()) {
    if (seen.has(start)) continue;
    const loop: THREE.Vector2[] = [];
    let prev = -1;
    let cur = start;
    while (!seen.has(cur)) {
      seen.add(cur);
      loop.push(point(cur));
      const n = adj.get(cur)!;
      const next = n[0] !== prev ? n[0] : n[1];
      prev = cur;
      if (next === undefined) break;
      cur = next;
    }
    // canvas y runs down; flip so the type stands upright
    loops.push(loop.map((p) => new THREE.Vector2(p.x, -p.y)));
  }
  return loops;
}

/* Ramer–Douglas–Peucker on a closed loop. */
function simplify(loop: THREE.Vector2[], eps: number) {
  if (loop.length < 8) return loop;
  let far = 0;
  let best = -1;
  for (let i = 1; i < loop.length; i++) {
    const d = loop[i].distanceToSquared(loop[0]);
    if (d > best) {
      best = d;
      far = i;
    }
  }
  const a = rdp(loop.slice(0, far + 1), eps);
  const b = rdp([...loop.slice(far), loop[0]], eps);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
}

function rdp(pts: THREE.Vector2[], eps: number): THREE.Vector2[] {
  if (pts.length < 3) return pts;
  const a = pts[0];
  const b = pts[pts.length - 1];
  const ab = b.clone().sub(a);
  const len = ab.length() || 1;
  let idx = 0;
  let max = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs(ab.x * (a.y - pts[i].y) - ab.y * (a.x - pts[i].x)) / len;
    if (d > max) {
      max = d;
      idx = i;
    }
  }
  if (max <= eps) return [a, b];
  return [...rdp(pts.slice(0, idx + 1), eps).slice(0, -1), ...rdp(pts.slice(idx), eps)];
}

/* Outer outlines and their holes (the counters of the 8), by containment depth. */
function toShapes(loops: THREE.Vector2[][]) {
  const inside = (p: THREE.Vector2, poly: THREE.Vector2[]) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i];
      const b = poly[j];
      if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c;
    }
    return c;
  };
  const area = (l: THREE.Vector2[]) => Math.abs(THREE.ShapeUtils.area(l));
  const info = loops.map((l, i) => {
    const parents = loops.map((_, j) => j).filter((j) => j !== i && inside(l[0], loops[j]));
    return { l, depth: parents.length, parents };
  });
  const shapes = new Map<number, THREE.Shape>();
  info.forEach((it, i) => {
    if (it.depth % 2 === 0) shapes.set(i, new THREE.Shape(it.l));
  });
  info.forEach((it) => {
    if (it.depth % 2 === 1) {
      const owner = it.parents.filter((j) => shapes.has(j)).sort((a, b) => area(loops[a]) - area(loops[b]))[0];
      if (owner !== undefined) shapes.get(owner)!.holes.push(new THREE.Path(it.l));
    }
  });
  return [...shapes.values()];
}
