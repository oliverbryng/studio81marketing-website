import * as THREE from 'three';

/*
 * Everything shown on the screens in the hero story, drawn in code for a placeholder brand
 * ("Your brand"): the bottle's label, ad posters, a billboard, a web page and a social post.
 * No real clients, numbers or results. Warm palette to match the scene.
 */

const SERIF = '"Fraunces Variable", Georgia, serif';
const SANS = '"Geist Variable", system-ui, sans-serif';
const MONO = '"Geist Mono Variable", ui-monospace, monospace';

const C = {
  cream: '#f4eee5',
  paper: '#efe7da',
  sand: '#e2d5c1',
  taupe: '#8e8279',
  ink: '#1d1a17',
  deep: '#2b241f',
  gold: '#c9a46a',
  goldDeep: '#9c7a45',
  soft: '#6d635b',
};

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
  return { c, g: c.getContext('2d')! };
}

function tex(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

/** The product, drawn flat for the ads: a frosted glass flacon, gold cap, cream label. */
function bottle(g: CanvasRenderingContext2D, cx: number, base: number, h: number, dark = false) {
  const w = h * 0.56;
  const body = h * 0.66;
  const top = base - body;
  const r = w * 0.14;
  // contact shadow
  const sh = g.createRadialGradient(cx, base, 0, cx, base, w);
  sh.addColorStop(0, dark ? 'rgba(0,0,0,0.5)' : 'rgba(60,40,20,0.35)');
  sh.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sh;
  g.fillRect(cx - w, base - w * 0.16, w * 2, w * 0.32);
  // frosted body
  const b = g.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
  b.addColorStop(0, dark ? '#a39a90' : '#cbc2b6');
  b.addColorStop(0.12, '#f7f2eb');
  b.addColorStop(0.5, '#ebe4da');
  b.addColorStop(0.88, '#f4efe7');
  b.addColorStop(1, dark ? '#857b70' : '#b5ab9e');
  g.fillStyle = b;
  rr(g, cx - w / 2, top, w, body, r);
  g.fill();
  // glass edge highlights
  g.fillStyle = 'rgba(255,255,255,0.6)';
  g.fillRect(cx - w * 0.44, top + r, w * 0.025, body - r * 2);
  g.fillRect(cx + w * 0.41, top + r, w * 0.015, body - r * 2);
  // neck + faceted gold cap
  const nw = w * 0.3;
  g.fillStyle = '#e9e2d7';
  g.fillRect(cx - nw / 2, top - h * 0.05, nw, h * 0.05);
  const cw = w * 0.5;
  const ch = h * 0.27;
  const cy = top - h * 0.05 - ch;
  const cg = g.createLinearGradient(cx - cw / 2, 0, cx + cw / 2, 0);
  cg.addColorStop(0, C.goldDeep);
  cg.addColorStop(0.2, '#e8c98b');
  cg.addColorStop(0.32, C.gold);
  cg.addColorStop(0.5, '#f3dcab');
  cg.addColorStop(0.68, C.gold);
  cg.addColorStop(1, '#7d5f33');
  g.fillStyle = cg;
  rr(g, cx - cw / 2, cy, cw, ch, cw * 0.04);
  g.fill();
  // label
  g.fillStyle = C.paper;
  g.fillRect(cx - w * 0.36, top + body * 0.28, w * 0.72, body * 0.44);
  g.strokeStyle = 'rgba(29,26,23,0.5)';
  g.lineWidth = Math.max(1, w * 0.006);
  g.strokeRect(cx - w * 0.32, top + body * 0.32, w * 0.64, body * 0.36);
  g.fillStyle = C.ink;
  g.font = `italic 300 ${w * 0.15}px ${SERIF}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('Your brand', cx, top + body * 0.48);
}

/**
 * The bottle's front label as three masks (R = paper, G = outline lettering, B = filled lettering),
 * so the shader can "draw" it: paper appears, the outline is traced left to right, then it fills in.
 */
export function labelMaskTexture() {
  const W = 1024;
  const H = 804;
  const { c, g } = canvas(W, H);
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'lighter';
  // R: paper with softly rounded corners
  g.fillStyle = '#ff0000';
  rr(g, 6, 6, W - 12, H - 12, 18);
  g.fill();
  const lettering = (style: 'stroke' | 'fill', col: string) => {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.strokeStyle = col;
    g.fillStyle = col;
    // thin rule frame
    g.lineWidth = 3;
    rr(g, 46, 46, W - 92, H - 92, 10);
    g.stroke();
    g.font = `italic 400 156px ${SERIF}`;
    if (style === 'stroke') {
      g.lineWidth = 3.2;
      g.strokeText('Your brand', W / 2, H * 0.44);
    } else g.fillText('Your brand', W / 2, H * 0.44);
    g.font = `400 26px ${MONO}`;
    g.lineWidth = 1.2;
    const small = 'PLACEHOLDER LABEL';
    if (style === 'stroke') g.strokeText(small, W / 2, H * 0.7);
    else g.fillText(small, W / 2, H * 0.7);
    g.fillRect(W / 2 - 40, H * 0.6, 80, 2);
  };
  lettering('stroke', '#00ff00');
  lettering('fill', '#0000ff');
  g.globalCompositeOperation = 'source-over';
  return tex(c, false);
}

/** Portrait campaign poster. Two looks, dark and light. */
export function posterTexture(look: 'dark' | 'light' = 'dark') {
  const { c, g } = canvas(800, 1150);
  const dark = look === 'dark';
  const bg = g.createRadialGradient(400, 820, 40, 400, 700, 820);
  bg.addColorStop(0, dark ? '#4a3d33' : '#f7f1e8');
  bg.addColorStop(1, dark ? C.deep : C.sand);
  g.fillStyle = bg;
  g.fillRect(0, 0, 800, 1150);
  g.fillStyle = dark ? C.cream : C.ink;
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  g.font = `300 112px ${SERIF}`;
  g.fillText(dark ? 'Made to' : 'Quietly', 60, 176);
  g.font = `italic 300 112px ${SERIF}`;
  g.fillText(dark ? 'be noticed.' : 'iconic.', 60, 288);
  bottle(g, 400, 1010, 600, dark);
  g.font = `400 20px ${MONO}`;
  g.fillStyle = dark ? '#b5a898' : C.soft;
  g.fillText('YOUR BRAND', 62, 1098);
  g.textAlign = 'right';
  g.fillText('PLACEHOLDER AD', 738, 1098);
  return tex(c);
}

/** Wide billboard. */
export function billboardTexture() {
  const { c, g } = canvas(1600, 640);
  const bg = g.createLinearGradient(0, 0, 1600, 640);
  bg.addColorStop(0, C.cream);
  bg.addColorStop(1, C.sand);
  g.fillStyle = bg;
  g.fillRect(0, 0, 1600, 640);
  g.fillStyle = C.ink;
  g.textAlign = 'left';
  g.font = `300 148px ${SERIF}`;
  g.fillText('Your product.', 84, 290);
  g.font = `italic 300 148px ${SERIF}`;
  g.fillText('Everywhere.', 84, 448);
  bottle(g, 1290, 600, 540);
  g.font = `400 22px ${MONO}`;
  g.fillStyle = C.soft;
  g.fillText('YOUR BRAND  ·  PLACEHOLDER AD', 88, 566);
  return tex(c);
}

/** A product page in a browser window. */
export function browserTexture() {
  const W = 1400;
  const H = 900;
  const { c, g } = canvas(W, H);
  g.fillStyle = C.cream;
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#e4dbcf';
  g.fillRect(0, 0, W, 62);
  ['#c9bcac', '#d8cdbf', '#d8cdbf'].forEach((col, i) => {
    g.fillStyle = col;
    g.beginPath();
    g.arc(36 + i * 28, 31, 8, 0, Math.PI * 2);
    g.fill();
  });
  g.fillStyle = C.cream;
  rr(g, W / 2 - 210, 15, 420, 32, 16);
  g.fill();
  g.fillStyle = C.soft;
  g.font = `400 18px ${MONO}`;
  g.textAlign = 'center';
  g.fillText('yourbrand.com', W / 2, 37);
  g.textAlign = 'left';
  g.fillStyle = C.ink;
  g.font = `italic 300 34px ${SERIF}`;
  g.fillText('Your brand', 64, 130);
  g.font = `500 19px ${SANS}`;
  ['Shop', 'Story', 'Journal'].forEach((t, i) => g.fillText(t, W - 360 + i * 104, 128));
  g.font = `300 92px ${SERIF}`;
  g.fillText('Meet the', 64, 326);
  g.font = `italic 300 92px ${SERIF}`;
  g.fillText('new standard.', 64, 424);
  g.font = `400 25px ${SANS}`;
  g.fillStyle = C.soft;
  g.fillText('A short line about why it is worth it.', 66, 492);
  g.fillStyle = C.ink;
  rr(g, 64, 548, 214, 62, 31);
  g.fill();
  g.fillStyle = C.cream;
  g.font = `500 21px ${SANS}`;
  g.fillText('Shop now', 112, 586);
  const pg = g.createRadialGradient(1040, 640, 20, 1040, 520, 420);
  pg.addColorStop(0, '#d9ccb9');
  pg.addColorStop(1, '#ece4d8');
  g.fillStyle = pg;
  rr(g, 760, 176, 580, 610, 18);
  g.fill();
  bottle(g, 1050, 740, 500);
  g.fillStyle = '#e7dfd3';
  [0, 1, 2].forEach((i) => {
    rr(g, 64 + i * 224, 676, 204, 164, 14);
    g.fill();
  });
  return tex(c);
}

/** A social post on a phone screen. */
export function phoneTexture() {
  const W = 600;
  const H = 1260;
  const { c, g } = canvas(W, H);
  g.fillStyle = '#16120f';
  g.fillRect(0, 0, W, H);
  g.fillStyle = C.cream;
  g.font = `500 26px ${SANS}`;
  g.textAlign = 'left';
  g.fillText('9:41', 48, 66);
  const av = g.createLinearGradient(40, 130, 110, 200);
  av.addColorStop(0, '#f1d79f');
  av.addColorStop(1, C.goldDeep);
  g.fillStyle = av;
  g.beginPath();
  g.arc(80, 170, 34, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = C.cream;
  g.font = `600 28px ${SANS}`;
  g.fillText('yourbrand', 132, 164);
  g.fillStyle = '#9b8f84';
  g.font = `400 22px ${SANS}`;
  g.fillText('Placeholder post', 132, 196);
  const ig = g.createRadialGradient(300, 720, 30, 300, 620, 440);
  ig.addColorStop(0, '#e9dccb');
  ig.addColorStop(1, '#bfae98');
  g.fillStyle = ig;
  g.fillRect(0, 236, W, 640);
  g.fillStyle = C.ink;
  g.font = `italic 300 66px ${SERIF}`;
  g.fillText('Out now.', 40, 326);
  bottle(g, 300, 850, 500);
  g.strokeStyle = C.cream;
  g.lineWidth = 4;
  [48, 112, 176].forEach((x) => {
    g.beginPath();
    g.arc(x, 936, 15, 0, Math.PI * 2);
    g.stroke();
  });
  g.fillStyle = '#d9cfc2';
  rr(g, 40, 990, 420, 20, 10);
  g.fill();
  g.fillStyle = '#6d635b';
  rr(g, 40, 1030, 320, 20, 10);
  g.fill();
  g.fillStyle = C.cream;
  rr(g, 40, 1110, W - 80, 76, 38);
  g.fill();
  g.fillStyle = C.ink;
  g.font = `600 26px ${SANS}`;
  g.textAlign = 'center';
  g.fillText('Shop now', W / 2, 1157);
  return tex(c);
}

/** A newsletter open in a mail app on the phone (only used for the "Newsletters" picture). */
export function newsletterTexture() {
  const W = 600;
  const H = 1260;
  const { c, g } = canvas(W, H);
  g.fillStyle = C.cream;
  g.fillRect(0, 0, W, H);
  g.fillStyle = C.ink;
  g.font = `500 26px ${SANS}`;
  g.textAlign = 'left';
  g.fillText('9:41', 48, 66);
  g.fillStyle = C.soft;
  g.font = `400 22px ${SANS}`;
  g.fillText('‹ Inbox', 40, 128);
  // sender row
  g.fillStyle = C.ink;
  g.beginPath();
  g.arc(72, 196, 28, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = C.cream;
  g.font = `italic 300 30px ${SERIF}`;
  g.textAlign = 'center';
  g.fillText('Y', 72, 206);
  g.textAlign = 'left';
  g.fillStyle = C.ink;
  g.font = `600 24px ${SANS}`;
  g.fillText('Your Brand', 116, 190);
  g.fillStyle = C.soft;
  g.font = `400 20px ${SANS}`;
  g.fillText('to me · Placeholder newsletter', 116, 220);
  g.strokeStyle = '#ddd2c3';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(40, 262);
  g.lineTo(W - 40, 262);
  g.stroke();
  // the mail itself
  g.fillStyle = C.ink;
  g.font = `italic 300 30px ${SERIF}`;
  g.textAlign = 'center';
  g.fillText('Your brand', W / 2, 330);
  const hero = g.createLinearGradient(0, 360, 0, 760);
  hero.addColorStop(0, '#e9d8bd');
  hero.addColorStop(1, '#c9ae86');
  g.fillStyle = hero;
  rr(g, 40, 360, W - 80, 400, 10);
  g.fill();
  bottle(g, W / 2, 720, 300);
  g.fillStyle = C.ink;
  g.font = `300 52px ${SERIF}`;
  g.fillText('Something new', W / 2, 840);
  g.font = `italic 300 52px ${SERIF}`;
  g.fillText('is coming.', W / 2, 900);
  g.fillStyle = '#d6cbbc';
  [[70, 950, 460], [110, 984, 380], [150, 1018, 300]].forEach(([, y, w]) => {
    rr(g, (W - w) / 2, y, w, 14, 7);
    g.fill();
  });
  g.fillStyle = C.ink;
  rr(g, W / 2 - 130, 1080, 260, 70, 35);
  g.fill();
  g.fillStyle = C.cream;
  g.font = `500 24px ${SANS}`;
  g.fillText('Read more', W / 2, 1124);
  return tex(c);
}

/** Soft round shadow / glow. */
export function radialTexture(inner = 'rgba(0,0,0,0.8)', mid = 'rgba(0,0,0,0.3)') {
  const { c, g } = canvas(256, 256);
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, inner);
  grd.addColorStop(0.45, mid);
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return tex(c);
}
