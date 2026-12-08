import { useRef, useState } from 'react';
import { gsap, useGSAP } from '../../lib/gsap';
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
        <img className="loader__logo" src={`${import.meta.env.BASE_URL}brand/studio81-logo-white-640.png`} alt="" width={640} height={305} />
        <span className="loader__count" ref={count}>
          00
        </span>
      </div>
    </div>
  );
}

/** Animated film grain, 5% opacity, 8 steps per second (MOTION.md §5). */
export function Grain() {
  return <div className="grain" aria-hidden="true" />;
}
