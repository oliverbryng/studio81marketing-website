import { useRef, useState } from 'react';
import { gsap, useGSAP } from '../../lib/gsap';
import { hasFinePointer, motionOn } from '../../lib/env';
import { showStage } from '../../lib/stage';
import { lockScroll } from '../../lib/scroll';

/*
 * First visit per session only (home page): counter 00 → 81 in 1.1s, then the panel lifts.
 * 81 is the brand number. Never longer than 1.5s. Skipped for reduced motion.
 */
export function Loader() {
  const [show] = useState(() => document.documentElement.classList.contains('has-loader'));
  const [gone, setGone] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      if (!show) return;
      lockScroll(true);
      const n = { v: 0 };
      gsap
        .timeline({ onComplete: () => setGone(true) })
        .to(n, {
          v: 81,
          duration: 1.1,
          ease: 'power2.inOut',
          onUpdate: () => {
            if (count.current) count.current.textContent = String(Math.round(n.v)).padStart(2, '0');
          },
        })
        .fromTo('.loader__bar i', { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: 'power2.inOut' }, 0)
        .from('.loader__logo', { opacity: 0, scale: 0.96, duration: 0.8, ease: 'expo.out' }, 0)
        .add(() => {
          try {
            sessionStorage.setItem('s81-seen', '1');
          } catch {
            /* private mode */
          }
          document.documentElement.classList.remove('has-loader');
          lockScroll(false);
          showStage();
        }, 1.15)
        .to(root.current, { yPercent: -100, duration: 0.9, ease: 'expo.inOut' }, 1.15)
        .to('.loader__inner', { yPercent: 40, duration: 0.9, ease: 'expo.inOut' }, 1.15);
    },
    { scope: root },
  );

  if (!show || gone) return null;
  return (
    <div className="loader theme-dark" ref={root} aria-hidden="true">
      <div className="loader__inner">
        <div className="loader__top container label">
          <span>Studio81 Marketing</span>
          <span className="loader__bar">
            <i />
          </span>
          <span>Entering the studio</span>
        </div>
        <img className="loader__logo" src="/brand/studio81-logo-white-640.png" alt="" width={640} height={305} />
        <span className="loader__count" ref={count}>
          00
        </span>
      </div>
    </div>
  );
}

/*
 * Cursor: 8px dot + 40px ring, mix-blend-mode difference. Grows over links;
 * shows a label over anything with data-cursor="View". Fine pointers only.
 */
export function Cursor() {
  const [enabled] = useState(() => hasFinePointer() && motionOn());
  const root = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useGSAP(
    (_c, contextSafe) => {
      if (!enabled || !contextSafe) return;
      document.documentElement.classList.add('has-cursor');
      const el = root.current!;
      const dot = el.querySelector('.cursor__dot')!;
      const ring = el.querySelector('.cursor__ring')!;
      gsap.set([dot, ring], { xPercent: -50, yPercent: -50 });
      const dx = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power3.out' });
      const dy = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power3.out' });
      const rx = gsap.quickTo(ring, 'x', { duration: 0.5, ease: 'power3.out' });
      const ry = gsap.quickTo(ring, 'y', { duration: 0.5, ease: 'power3.out' });
      let shown = false;

      const move = contextSafe((e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        if (!shown) {
          shown = true;
          gsap.set([dot, ring], { x: e.clientX, y: e.clientY });
          el.classList.add('is-visible');
        }
        dx(e.clientX);
        dy(e.clientY);
        rx(e.clientX);
        ry(e.clientY);
      });
      const over = (e: PointerEvent) => {
        const t = e.target as Element | null;
        const labelled = t?.closest<HTMLElement>('[data-cursor]');
        const link = t?.closest('a, button, [role="button"], label, select, summary');
        const text = t?.closest('input, textarea');
        el.classList.toggle('is-label', !!labelled);
        el.classList.toggle('is-link', !labelled && !!link);
        el.classList.toggle('is-text', !!text);
        if (labelled && label.current) label.current.textContent = labelled.dataset.cursor || '';
      };
      const down = () => el.classList.add('is-down');
      const up = () => el.classList.remove('is-down');
      const leave = () => {
        shown = false;
        el.classList.remove('is-visible');
      };
      window.addEventListener('pointermove', move, { passive: true });
      document.addEventListener('pointerover', over, { passive: true });
      window.addEventListener('pointerdown', down);
      window.addEventListener('pointerup', up);
      document.documentElement.addEventListener('pointerleave', leave);
      return () => {
        document.documentElement.classList.remove('has-cursor');
        window.removeEventListener('pointermove', move);
        document.removeEventListener('pointerover', over);
        window.removeEventListener('pointerdown', down);
        window.removeEventListener('pointerup', up);
        document.documentElement.removeEventListener('pointerleave', leave);
      };
    },
    { scope: root },
  );

  if (!enabled) return null;
  return (
    <div className="cursor" ref={root} aria-hidden="true">
      <div className="cursor__ring">
        <span className="cursor__label label" ref={label} />
      </div>
      <div className="cursor__dot" />
    </div>
  );
}

/** Animated film grain, 5% opacity, 8 steps per second (MOTION.md §5). */
export function Grain() {
  return <div className="grain" aria-hidden="true" />;
}
