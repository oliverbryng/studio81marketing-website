import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

/*
 * Motion system — every value from MOTION.md.
 * Entrances: expo.out, up only, play once. Scrub only for hero parallax,
 * the statement word-fill and small image parallax. No pinning.
 */
const EASE_OUT = 'expo.out';
const D = { base: 0.6, slow: 0.9, image: 1.2 };
const STAGGER = { line: 0.06, word: 0.04, card: 0.08 };
const START = 'top 85%';

export function initMotion() {
  const mm = gsap.matchMedia();

  mm.add(
    {
      motion: '(prefers-reduced-motion: no-preference)',
      reduce: '(prefers-reduced-motion: reduce)',
      desktop: '(min-width: 901px)',
    },
    (ctx) => {
      const { motion, desktop } = ctx.conditions;

      if (!motion) {
        // Reduced motion: everything visible immediately, nothing moves.
        document.documentElement.classList.remove('js-motion');
        return;
      }

      heroIntro();
      heroScroll(desktop);
      headings();
      statementFill();
      reveals();
      images(desktop);
    },
  );
}

/* ---------- Hero: first 1.2s (MOTION.md §7) ---------- */
function heroIntro() {
  const nav = document.querySelector('[data-nav]');
  const lines = gsap.utils.toArray('.hero__title .line > span');
  const fades = gsap.utils.toArray('[data-hero-fade]');
  // Clockwise from top-left: top → right → bottom → left
  const frameLines = gsap.utils.toArray('.hero__frame-line');

  const tl = gsap.timeline({ defaults: { ease: EASE_OUT } });
  tl.to(nav, { opacity: 1, duration: 0.4, ease: 'power2.out' }, 0)
    .to(lines, { y: 0, duration: D.slow, stagger: STAGGER.line }, 0.15)
    .fromTo(fades, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: D.base, stagger: 0.06 }, 0.7);

  frameLines.forEach((line, i) => {
    const axis = line.hasAttribute('data-frame-x') ? 'scaleX' : 'scaleY';
    tl.to(line, { [axis]: 1, duration: 0.55, ease: 'power3.inOut' }, 0.55 + i * 0.28);
  });
  return tl;
}

function heroScroll(desktop) {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const st = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };

  gsap.to('.hero__title', { yPercent: desktop ? -14 : -8, ease: 'none', scrollTrigger: st });
  gsap.to('[data-hero-ghost]', { xPercent: -10, ease: 'none', scrollTrigger: st });
  gsap.to('.hero__frame', { opacity: 0, ease: 'none', scrollTrigger: { ...st, end: '40% top' } });
}

/* ---------- Section headings: masked line rise ---------- */
function headings() {
  gsap.utils.toArray('[data-split]').forEach((el) => {
    SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      linesClass: 'split-line',
      autoSplit: true,
      onSplit(self) {
        return gsap.from(self.lines, {
          yPercent: 105,
          duration: D.slow,
          ease: EASE_OUT,
          stagger: STAGGER.line,
          scrollTrigger: { trigger: el, start: START, once: true },
        });
      },
    });
  });
}

/* ---------- Editorial statement: words fill in with scroll ---------- */
function statementFill() {
  gsap.utils.toArray('[data-fill]').forEach((el) => {
    SplitText.create(el, {
      type: 'words',
      wordsClass: 'word',
      autoSplit: true,
      onSplit(self) {
        return gsap.fromTo(
          self.words,
          { opacity: 0.16 },
          {
            opacity: 1,
            ease: 'none',
            stagger: 0.1,
            scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 50%', scrub: 0.6 },
          },
        );
      },
    });
  });
}

/* ---------- Blocks: batched fade-up ---------- */
function reveals() {
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%',
    once: true,
    onEnter: (batch) =>
      gsap.to(batch, { opacity: 1, y: 0, duration: D.base * 1.3, ease: EASE_OUT, stagger: STAGGER.card, overwrite: true }),
  });
}

/* ---------- Images: clip wipe from the bottom + gentle parallax ---------- */
function images(desktop) {
  gsap.utils.toArray('[data-reveal-image]').forEach((figure) => {
    const inner = figure.querySelector('[data-parallax]');

    gsap.to(figure, {
      clipPath: 'inset(0% 0 0 0)',
      duration: D.image,
      ease: EASE_OUT,
      scrollTrigger: { trigger: figure, start: START, once: true },
    });
    if (inner) {
      gsap.from(inner, { scale: 1.08, duration: D.image * 1.2, ease: EASE_OUT, scrollTrigger: { trigger: figure, start: START, once: true } });
    }

    if (desktop && inner) {
      gsap.fromTo(
        inner,
        { yPercent: -5 },
        { yPercent: 5, ease: 'none', scrollTrigger: { trigger: figure, start: 'top bottom', end: 'bottom top', scrub: true } },
      );
    }
  });
}
