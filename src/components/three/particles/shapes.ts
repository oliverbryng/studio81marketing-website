/*
 * Shape sampling for the particle mark.
 * A shape (the real logo PNG, or a word set in Fraunces) is drawn to an offscreen canvas and
 * sampled on a regular grid inside its filled pixels, so the assembled mark reads crisply.
 * Everything is seeded: the same shape gives the same points on every visit.
 * Points are normalised so the shape is 1 unit wide and centred on 0,0.
 */

export type Shape = {
  /** x,y pairs, normalised: x in [-0.5, 0.5], y in [-aspect/2, aspect/2] */
  points: Float32Array;
  /** height / width */
  aspect: number;
  /** grid step in normalised units (used to size the dots) */
  step: number;
};

export function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleCanvas(ctx: CanvasRenderingContext2D, w: number, h: number, count: number, seed: number): Shape {
  const data = ctx.getImageData(0, 0, w, h).data;
  const on = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    return data[i + 3] > 140 && data[i] > 120;
  };
  let filled = 0;
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (on(x, y)) filled += 4;

  const rand = mulberry32(seed);
  const step = Math.max(1, Math.sqrt(filled / count));
  const raw: number[] = [];
  for (let y = step / 2; y < h; y += step) {
    for (let x = step / 2; x < w; x += step) {
      const jx = x + (rand() - 0.5) * step * 0.35;
      const jy = y + (rand() - 0.5) * step * 0.35;
      const px = Math.min(w - 1, Math.max(0, Math.round(jx)));
      const py = Math.min(h - 1, Math.max(0, Math.round(jy)));
      if (on(px, py)) raw.push(jx, jy);
    }
  }

  // Exactly `count` points: drop a seeded selection, or duplicate with a tiny offset.
  let n = raw.length / 2;
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  const out = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const k = idx[i % Math.max(1, n)] ?? 0;
    const dup = i >= n;
    out[i * 2] = raw[k * 2] + (dup ? (rand() - 0.5) * step * 0.6 : 0);
    out[i * 2 + 1] = raw[k * 2 + 1] + (dup ? (rand() - 0.5) * step * 0.6 : 0);
  }
  if (n === 0) n = 1;

  // Bounding box → normalise to width 1, centred, y up.
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < count; i++) {
    const x = out[i * 2], y = out[i * 2 + 1];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const bw = Math.max(1, maxX - minX);
  const bh = Math.max(1, maxY - minY);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  for (let i = 0; i < count; i++) {
    out[i * 2] = (out[i * 2] - cx) / bw;
    out[i * 2 + 1] = -(out[i * 2 + 1] - cy) / bw;
  }
  return { points: out, aspect: bh / bw, step: step / bw };
}

/** Sample the real logo PNG (white artwork on transparent). */
export async function sampleImage(url: string, count: number, seed = 81): Promise<Shape> {
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  await img.decode();
  const w = 900;
  const h = Math.round((img.naturalHeight / img.naturalWidth) * w);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);
  return sampleCanvas(ctx, w, h, count, seed);
}

/** Sample a word set in the display face (Fraunces). */
export async function sampleText(
  text: string,
  count: number,
  { italic = true, weight = 300, seed = 81 }: { italic?: boolean; weight?: number; seed?: number } = {},
): Promise<Shape> {
  const size = 420;
  const font = `${italic ? 'italic ' : ''}${weight} ${size}px "Fraunces Variable", Georgia, serif`;
  try {
    await document.fonts.load(font, text);
  } catch {
    /* fall back to the serif stack */
  }
  const probe = document.createElement('canvas').getContext('2d')!;
  probe.font = font;
  const m = probe.measureText(text);
  const pad = size * 0.25;
  const w = Math.ceil(m.width + pad * 2);
  const h = Math.ceil(size * 1.35);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.font = font;
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, pad, h / 2);
  return sampleCanvas(ctx, w, h, count, seed);
}

/** Sort a shape's points left → right so two shapes morph with short, orderly paths. */
export function sortByX(shape: Shape): Shape {
  const n = shape.points.length / 2;
  const order = Array.from({ length: n }, (_, i) => i).sort(
    (a, b) => shape.points[a * 2] - shape.points[b * 2] || shape.points[a * 2 + 1] - shape.points[b * 2 + 1],
  );
  const out = new Float32Array(n * 2);
  order.forEach((k, i) => {
    out[i * 2] = shape.points[k * 2];
    out[i * 2 + 1] = shape.points[k * 2 + 1];
  });
  return { ...shape, points: out };
}
