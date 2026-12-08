import { useEffect, useRef } from 'react';
import '../../styles/hero-stage.css';
import { gsap } from '../../lib/gsap';
import { ShowcaseArt, type ArtKind } from './ShowcaseArt';

/**
 * The hero: a giant STUDIO81 wordmark with Studio81's six services as cards on a slow carousel.
 * Plain DOM and CSS transforms, no WebGL. One ticker reads `signal` and lays the cards out:
 * `intro` (0→1) deals them in, `p` (0→1, the pinned scroll) turns the carousel through the story
 * and at the end fans every card out side by side.
 */
export type HeroSignal = { intro: number; p: number; redraw?: () => void };

/** Card order on the ring. The story turns it so the step's card faces front. */
const CARDS: { art: ArtKind; label: string }[] = [
  { art: 'content', label: 'Content' },
  { art: 'identity', label: 'Branding' },
  { art: 'poster', label: 'Advertising' },
  { art: 'web', label: 'Web & SEO' },
  { art: 'social', label: 'Social' },
  { art: 'mail', label: 'Newsletters' },
];
const N = CARDS.length;
const STEP = 360 / N;

/** Ring angle at each point of the story: headline, Design, Advertising, Web & social, Growth. */
const KEYS: [number, number][] = [
  [0, 0],
  [0.225, STEP],
  [0.475, STEP * 2],
  [0.725, STEP * 3.5],
  [1, STEP * 5],
];

const WORD = 'STUDIO81'.split('');

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => 1 - Math.pow(1 - t, 4);

function ringAngle(p: number) {
  for (let i = 1; i < KEYS.length; i++) {
    const [p1, a1] = KEYS[i];
    if (p <= p1) {
      const [p0, a0] = KEYS[i - 1];
      return lerp(a0, a1, sstep(0, 1, (p - p0) / (p1 - p0)));
    }
  }
  return KEYS[KEYS.length - 1][1];
}

export default function HeroStage({
  signal,
  active,
  reduced,
  onReady,
}: {
  signal: HeroSignal;
  active: boolean;
  reduced: boolean;
  onReady?: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const live = useRef(active);
  useEffect(() => {
    live.current = active;
  }, [active]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const stage = el.querySelector<HTMLElement>('.hs-stage')!;
    const cards = Array.from(el.querySelectorAll<HTMLElement>('.hs-card'));
    const shades = cards.map((c) => c.querySelector<HTMLElement>('.hs-card__shade')!);
    const sheens = cards.map((c) => c.querySelector<HTMLElement>('.hs-card__sheen')!);
    const letters = Array.from(el.querySelectorAll<HTMLElement>('.hs-word i'));
    const word = el.querySelector<HTMLElement>('.hs-word')!;
    const glow = el.querySelector<HTMLElement>('.hs-glow')!;

    let w = 0;
    let h = 0;
    let portrait = false;
    const measure = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      portrait = w / h < 0.9;
      // card size: 3:2, like the tiles further down
      const cw = portrait ? Math.min(w * 0.7, 420) : Math.min(Math.max(w * 0.24, 250), 440, h * 0.42);
      el.style.setProperty('--cw', `${cw}px`);
      el.style.setProperty('--ch', `${(cw * 2) / 3}px`);
    };
    measure();
    const ro = new ResizeObserver(() => {
      measure();
      draw(performance.now() / 1000);
    });
    ro.observe(el);

    // pointer parallax, eased
    const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      ptr.tx = (e.clientX / window.innerWidth) * 2 - 1;
      ptr.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    if (!reduced) window.addEventListener('pointermove', onMove, { passive: true });

    function draw(t: number) {
      const { intro, p } = signal;
      const cw = parseFloat(el!.style.getPropertyValue('--cw'));
      const R = cw * (portrait ? 0.95 : 1.12);

      ptr.x += (ptr.tx - ptr.x) * 0.06;
      ptr.y += (ptr.ty - ptr.y) * 0.06;

      // the story moves the carousel aside for the captions, then centres it for the fan
      const story = sstep(0.02, 0.09, p);
      const fan = sstep(0.76, 0.97, p);
      const sx = portrait ? 0 : lerp(0, w * 0.1, story * (1 - fan));
      const sy = portrait ? lerp(0, -h * 0.05, story) + fan * h * 0.02 : lerp(0, -h * 0.215, story) + fan * h * 0.09;
      const sc = portrait ? lerp(1, 0.92, story) * lerp(1, 0.86, fan) : lerp(1, 0.82, story) * lerp(1, 0.96, fan);
      stage.style.transform =
        `translate3d(${sx}px, ${sy}px, 0) scale(${sc}) ` +
        `rotateX(${(-ptr.y * 4).toFixed(3)}deg) rotateY(${(ptr.x * 6).toFixed(3)}deg)`;

      // deal in: the ring spins up from a quarter turn back while the cards rise
      const spin = (1 - ease(clamp01(intro / 0.85))) * -100;
      const base = ringAngle(p) + spin;

      cards.forEach((card, i) => {
        const k = ease(clamp01((intro - 0.12 - i * 0.05) / 0.55));
        let theta = i * STEP - base;
        theta = ((((theta + 180) % 360) + 360) % 360) - 180; // -180..180
        const rad = (theta * Math.PI) / 180;
        const c = Math.cos(rad);
        const s = Math.sin(rad);
        const bob = reduced ? 0 : Math.sin(t * 0.7 + i * 1.3) * 5;

        // ring pose
        let x = s * R;
        let z = (c - 1) * R * 0.9;
        let y = bob;
        let ry = -theta * 0.55;
        let rz = 0;
        let op = sstep(-0.55, 0.35, c);
        let dark = (1 - c) * 0.42;

        // fan pose: every card side by side, a hand of cards
        if (fan > 0) {
          const j = i - (N - 1) / 2;
          const gap = portrait ? cw * 0.36 : cw * 0.6;
          const fx = j * gap;
          const fy = Math.abs(j) * Math.abs(j) * cw * 0.03 + bob * 0.6;
          const fz = -Math.abs(j) * cw * 0.12;
          x = lerp(x, fx, fan);
          y = lerp(y, fy, fan);
          z = lerp(z, fz, fan);
          ry = lerp(ry, j * -4, fan);
          rz = lerp(rz, j * 3.2, fan);
          op = lerp(op, 1, fan);
          dark = lerp(dark, Math.abs(j) * 0.08, fan);
        }

        y += (1 - k) * h * 0.7;
        const rx = (1 - k) * 28;
        card.style.opacity = (op * clamp01(k * 1.6)).toFixed(3);
        card.style.zIndex = String(Math.round(1000 + z));
        card.style.transform =
          `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) ` +
          `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
        shades[i].style.opacity = dark.toFixed(3);
        // a light sweep that follows the turn
        sheens[i].style.transform = `translateX(${(theta * 1.6 + ptr.x * 20).toFixed(1)}%)`;
      });

      // the wordmark: letters rise in, then it drifts back as the story starts
      letters.forEach((l, i) => {
        const k = ease(clamp01((intro - i * 0.045) / 0.5));
        l.style.transform = `translate3d(0, ${((1 - k) * 105).toFixed(2)}%, 0)`;
      });
      word.style.transform =
        `translate3d(${(-ptr.x * 14).toFixed(1)}px, ${(-ptr.y * 8).toFixed(1)}px, 0) ` +
        `scale(${lerp(1, 0.94, story).toFixed(4)})`;
      word.style.opacity = lerp(lerp(1, 0.35, story), 0.75, fan).toFixed(3);
      glow.style.opacity = (sstep(0.1, 0.9, intro) * lerp(0.85, 1, fan)).toFixed(3);
      glow.style.transform = `translate3d(${sx * 0.8}px, ${sy}px, 0) scale(${lerp(1, 1.35, fan)})`;
    }

    signal.redraw = () => draw(0);
    draw(0);
    onReady?.();

    const tick = () => {
      if (live.current) draw(performance.now() / 1000);
    };
    if (!reduced) gsap.ticker.add(tick);
    return () => {
      ro.disconnect();
      gsap.ticker.remove(tick);
      window.removeEventListener('pointermove', onMove);
      signal.redraw = undefined;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, signal]);

  return (
    <div ref={root} className="hs" aria-hidden="true">
      <div className="hs-glow" />
      <div className="hs-word">
        {WORD.map((c, i) => (
          <span key={i} className={i >= 6 ? 'is-num' : undefined}>
            <i>{c}</i>
          </span>
        ))}
      </div>
      <div className="hs-view">
        <div className="hs-stage">
          {CARDS.map((c) => (
            <div key={c.art} className="hs-card">
              <div className="hs-card__media">
                <ShowcaseArt kind={c.art} />
                <span className="hs-card__sheen" />
              </div>
              <span className="hs-card__tag">{c.label}</span>
              <span className="hs-card__shade" />
            </div>
          ))}
        </div>
      </div>
      <div className="hs-grain" />
    </div>
  );
}
