import * as THREE from 'three';

/*
 * The "work" in the launch story, drawn in code: a label, a pack, a poster, a billboard,
 * a product page and a social post for a placeholder brand ("Your brand").
 * Monochrome, set in the site's own type. These are illustrations of the kind of work
 * Studio81 makes, not real client work.
 */

const SERIF = '"Fraunces Variable", Georgia, serif';
const SANS = '"Geist Variable", system-ui, sans-serif';
const MONO = '"Geist Mono Variable", ui-monospace, monospace';

export async function loadFonts() {
  await Promise.allSettled([
    document.fonts.load(`italic 300 100px ${SERIF}`),
    document.fonts.load(`300 100px ${SERIF}`),
    document.fonts.load(`500 40px ${SANS}`),
    document.fonts.load(`400 20px ${MONO}`),
  ]);
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return { c, ctx };
}

function tex(c: HTMLCanvasElement, aniso = 8) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** The product, drawn flat: a soft-lit bottle silhouette used inside the ads. */
function bottle(ctx: CanvasRenderingContext2D, cx: number, base: number, h: number, light = true) {
  const w = h * 0.36;
  const neck = w * 0.38;
  const g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
  if (light) {
    g.addColorStop(0, '#9a9995');
    g.addColorStop(0.35, '#f4f3f0');
    g.addColorStop(0.6, '#d9d8d4');
    g.addColorStop(1, '#6f6e6a');
  } else {
    g.addColorStop(0, '#1a1a19');
    g.addColorStop(0.35, '#4a4a47');
    g.addColorStop(1, '#0f0f0f');
  }
  // soft floor shadow
  const sh = ctx.createRadialGradient(cx, base, 0, cx, base, w * 1.1);
  sh.addColorStop(0, light ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.12)');
  sh.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sh;
  ctx.fillRect(cx - w * 1.2, base - w * 0.25, w * 2.4, w * 0.5);

  const body = h * 0.66;
  const top = base - body;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, base - w * 0.12);
  ctx.quadraticCurveTo(cx - w / 2, base, cx - w / 2 + w * 0.12, base);
  ctx.lineTo(cx + w / 2 - w * 0.12, base);
  ctx.quadraticCurveTo(cx + w / 2, base, cx + w / 2, base - w * 0.12);
  ctx.lineTo(cx + w / 2, top + w * 0.3);
  ctx.quadraticCurveTo(cx + w / 2, top, cx + neck / 2, top - w * 0.12);
  ctx.lineTo(cx + neck / 2, top - h * 0.1);
  ctx.lineTo(cx - neck / 2, top - h * 0.1);
  ctx.lineTo(cx - neck / 2, top - w * 0.12);
  ctx.quadraticCurveTo(cx - w / 2, top, cx - w / 2, top + w * 0.3);
  ctx.closePath();
  ctx.fill();
  // cap
  const cg = ctx.createLinearGradient(cx - neck, 0, cx + neck, 0);
  cg.addColorStop(0, '#050505');
  cg.addColorStop(0.4, '#3a3a38');
  cg.addColorStop(1, '#050505');
  ctx.fillStyle = cg;
  roundRect(ctx, cx - neck * 0.62, top - h * 0.1 - h * 0.17, neck * 1.24, h * 0.18, neck * 0.12);
  ctx.fill();
  // label band
  ctx.fillStyle = light ? '#0a0a0a' : '#f4f3f0';
  ctx.fillRect(cx - w / 2, base - body * 0.62, w, body * 0.34);
  ctx.fillStyle = light ? '#f4f3f0' : '#0a0a0a';
  ctx.font = `italic 300 ${w * 0.2}px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Your brand', cx, base - body * 0.45);
}

/** Wrap-around label for the 3D bottle (repeats twice around the body). */
export function labelTexture() {
  const { c, ctx } = canvas(1024, 384);
  ctx.fillStyle = '#0a0a0a';
  ctx.fillRect(0, 0, 1024, 384);
  ctx.fillStyle = '#f4f3f0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const x of [256, 768]) {
    ctx.font = `italic 300 92px ${SERIF}`;
    ctx.fillText('Your brand', x, 170);
    ctx.font = `400 22px ${MONO}`;
    ctx.fillStyle = '#8c8b87';
    ctx.fillText('PLACEHOLDER PRODUCT', x, 262);
    ctx.fillStyle = '#f4f3f0';
  }
  const t = tex(c);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** Front of the pack. */
export function packTexture() {
  const { c, ctx } = canvas(512, 760);
  const g = ctx.createLinearGradient(0, 0, 0, 760);
  g.addColorStop(0, '#161615');
  g.addColorStop(1, '#0a0a0a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 760);
  ctx.fillStyle = '#f4f3f0';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `italic 300 112px ${SERIF}`;
  ctx.fillText('Your', 44, 420);
  ctx.fillText('brand', 44, 528);
  ctx.font = `400 20px ${MONO}`;
  ctx.fillStyle = '#8c8b87';
  ctx.fillText('PLACEHOLDER PACK', 48, 700);
  return tex(c);
}

/** Portrait campaign poster (also used for the lit ad panels in the "bigger" scene). */
export function posterTexture() {
  const { c, ctx } = canvas(800, 1150);
  const g = ctx.createRadialGradient(400, 760, 40, 400, 700, 760);
  g.addColorStop(0, '#2c2c2a');
  g.addColorStop(1, '#070707');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 800, 1150);
  ctx.fillStyle = '#f4f3f0';
  ctx.textAlign = 'left';
  ctx.font = `300 118px ${SERIF}`;
  ctx.fillText('Made to', 56, 170);
  ctx.font = `italic 300 118px ${SERIF}`;
  ctx.fillText('be noticed.', 56, 284);
  bottle(ctx, 400, 1000, 560, true);
  ctx.font = `400 20px ${MONO}`;
  ctx.fillStyle = '#8c8b87';
  ctx.fillText('YOUR BRAND — CAMPAIGN', 56, 1100);
  return tex(c);
}

/** Wide outdoor billboard. */
export function billboardTexture() {
  const { c, ctx } = canvas(1600, 640);
  ctx.fillStyle = '#efeeea';
  ctx.fillRect(0, 0, 1600, 640);
  ctx.fillStyle = '#0a0a0a';
  ctx.textAlign = 'left';
  ctx.font = `300 150px ${SERIF}`;
  ctx.fillText('Your product.', 80, 300);
  ctx.font = `italic 300 150px ${SERIF}`;
  ctx.fillText('Everywhere.', 80, 460);
  bottle(ctx, 1290, 600, 520, false);
  ctx.font = `400 22px ${MONO}`;
  ctx.fillStyle = '#5e5d5a';
  ctx.fillText('YOUR BRAND', 84, 580);
  return tex(c);
}

/** A product page in a browser window. */
export function browserTexture() {
  const W = 1400;
  const H = 900;
  const { c, ctx } = canvas(W, H);
  ctx.fillStyle = '#f4f3f0';
  ctx.fillRect(0, 0, W, H);
  // window chrome
  ctx.fillStyle = '#dcdbd7';
  ctx.fillRect(0, 0, W, 64);
  ['#b3b2ae', '#c4c3bf', '#c4c3bf'].forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(36 + i * 30, 32, 8, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#f4f3f0';
  roundRect(ctx, W / 2 - 220, 16, 440, 32, 16);
  ctx.fill();
  ctx.fillStyle = '#5e5d5a';
  ctx.font = `400 18px ${MONO}`;
  ctx.textAlign = 'center';
  ctx.fillText('yourbrand.com', W / 2, 38);
  // site nav
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0a0a0a';
  ctx.font = `italic 300 34px ${SERIF}`;
  ctx.fillText('Your brand', 64, 132);
  ctx.font = `500 20px ${SANS}`;
  ['Shop', 'Story', 'Journal'].forEach((t, i) => ctx.fillText(t, W - 380 + i * 110, 130));
  // hero
  ctx.font = `300 96px ${SERIF}`;
  ctx.fillText('Meet the', 64, 330);
  ctx.font = `italic 300 96px ${SERIF}`;
  ctx.fillText('new standard.', 64, 430);
  ctx.font = `400 26px ${SANS}`;
  ctx.fillStyle = '#5e5d5a';
  ctx.fillText('A short line about why it is worth it.', 66, 500);
  ctx.fillStyle = '#0a0a0a';
  roundRect(ctx, 64, 556, 220, 64, 32);
  ctx.fill();
  ctx.fillStyle = '#f4f3f0';
  ctx.font = `500 22px ${SANS}`;
  ctx.fillText('Shop now  →', 100, 596);
  // product shot
  const g = ctx.createRadialGradient(1030, 620, 20, 1030, 520, 420);
  g.addColorStop(0, '#d2d1cd');
  g.addColorStop(1, '#e9e8e4');
  ctx.fillStyle = g;
  roundRect(ctx, 760, 180, 580, 600, 18);
  ctx.fill();
  bottle(ctx, 1050, 730, 470, false);
  // cards
  ctx.fillStyle = '#e6e5e1';
  [0, 1, 2].forEach((i) => {
    roundRect(ctx, 64 + i * 225, 680, 205, 160, 14);
    ctx.fill();
  });
  return tex(c);
}

/** A social post on a phone screen. */
export function phoneTexture() {
  const W = 600;
  const H = 1260;
  const { c, ctx } = canvas(W, H);
  ctx.fillStyle = '#0c0c0c';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#f4f3f0';
  ctx.font = `500 26px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText('9:41', 48, 66);
  // post header
  const av = ctx.createLinearGradient(40, 130, 110, 200);
  av.addColorStop(0, '#f4f3f0');
  av.addColorStop(1, '#6f6e6a');
  ctx.fillStyle = av;
  ctx.beginPath();
  ctx.arc(80, 170, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4f3f0';
  ctx.font = `600 28px ${SANS}`;
  ctx.fillText('yourbrand', 132, 164);
  ctx.fillStyle = '#8c8b87';
  ctx.font = `400 22px ${SANS}`;
  ctx.fillText('Sponsored', 132, 196);
  // image
  const g = ctx.createRadialGradient(300, 700, 30, 300, 620, 420);
  g.addColorStop(0, '#3a3a38');
  g.addColorStop(1, '#141413');
  ctx.fillStyle = g;
  ctx.fillRect(0, 236, W, 640);
  ctx.fillStyle = '#f4f3f0';
  ctx.font = `italic 300 64px ${SERIF}`;
  ctx.fillText('Out now.', 40, 320);
  bottle(ctx, 300, 840, 470, true);
  // actions
  ctx.fillStyle = '#f4f3f0';
  [48, 112, 176].forEach((x) => {
    ctx.beginPath();
    ctx.arc(x, 936, 16, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#d9d8d4';
  roundRect(ctx, 40, 990, 420, 22, 11);
  ctx.fill();
  ctx.fillStyle = '#5e5d5a';
  roundRect(ctx, 40, 1032, 330, 22, 11);
  ctx.fill();
  ctx.fillStyle = '#f4f3f0';
  roundRect(ctx, 40, 1110, W - 80, 76, 38);
  ctx.fill();
  ctx.fillStyle = '#0a0a0a';
  ctx.font = `600 26px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('Shop now', W / 2, 1157);
  return tex(c);
}

/** Soft round contact shadow. */
export function shadowTexture() {
  const { c, ctx } = canvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(0,0,0,0.85)');
  g.addColorStop(0.5, 'rgba(0,0,0,0.35)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return tex(c, 1);
}
