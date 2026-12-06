import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { draft } from '../../content/site';
import { gsap, ScrollTrigger, SplitText, useGSAP } from '../../lib/gsap';
import { hasWebGL, motionOn, prefersReducedMotion } from '../../lib/env';
import { whenVisible } from '../../lib/stage';
import { scrollToElement } from '../../lib/scroll';
import { TLink } from '../layout/Transition';
import { Magnetic } from '../ui/Primitives';
import { Roll } from '../ui/Roll';
import type { HeroSignal } from '../three/HeroCanvas';

const HeroCanvas = lazy(() => import('../three/HeroCanvas'));

/** If WebGL fails for any reason, fall back to a CSS-only frame corridor. */
class CanvasBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function CssCorridor() {
  return (
    <div className="hero__fallback" aria-hidden="true">
      {Array.from({ length: 7 }, (_, i) => (
        <span key={i} style={{ transform: `translateZ(${-i * 260}px)`, opacity: 1 - i * 0.12 }} />
      ))}
    </div>
  );
}

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const signal = useRef<HeroSignal>({ progress: 0 }).current;
  const [active, setActive] = useState(true);
  const [ready, setReady] = useState(false);
  const [webgl] = useState(hasWebGL);
  const reduced = prefersReducedMotion();
  const [l1, l2, l3] = draft.heroLines;

  // Only render the 3D scene while the hero is on screen.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    const onVis = () => setActive(document.visibilityState === 'visible' && el.getBoundingClientRect().bottom > 0);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  useGSAP(
    (_c, contextSafe) => {
      const el = root.current;
      if (!el || !contextSafe || !motionOn()) return;

      // Scroll: pin for 130% of the viewport, dolly through the frames, headline rushes past.
      gsap
        .timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: el,
            start: 'top top',
            end: '+=130%',
            pin: true,
            scrub: true,
            onUpdate: (self) => {
              signal.progress = self.progress;
            },
          },
        })
        .to('.hero__title', { scale: 1.75, yPercent: -6, opacity: 0, ease: 'power2.in', duration: 0.55 }, 0)
        .to('.hero__top, .hero__bottom', { opacity: 0, y: -40, ease: 'power1.in', duration: 0.28 }, 0)
        .fromTo('.hero__end', { opacity: 0, y: 24 }, { opacity: 1, y: 0, ease: 'power2.out', duration: 0.2 }, 0.78)
        .to({}, { duration: 0.02 }, 0.98);

      // Entrance, once the loader / curtain has gone.
      const intro = contextSafe(() => {
        const split = SplitText.create('.hero__title', { type: 'words,chars', charsClass: 'hero__char' });
        gsap.set('.hero__line', { perspective: 800 });
        gsap.set('.hero__title', { visibility: 'visible' });
        gsap
          .timeline({ defaults: { ease: 'expo.out' } })
          .from(split.chars, { yPercent: 105, rotateX: -90, transformOrigin: '50% 100%', duration: 1.1, stagger: 0.018 }, 0.1)
          .from('.hero__top > *', { opacity: 0, y: 14, duration: 0.8, stagger: 0.06 }, 0.3)
          .from('.hero__bottom > *', { opacity: 0, y: 24, duration: 0.9, stagger: 0.08 }, 0.55);
      });
      return whenVisible(intro);
    },
    { scope: root },
  );

  useEffect(() => {
    if (ready) ScrollTrigger.refresh();
  }, [ready]);

  return (
    <section ref={root} className="hero theme-dark" data-theme="dark" aria-labelledby="hero-title">
      <div className={`hero__scene${ready || !webgl ? ' is-ready' : ''}`}>
        {webgl ? (
          <CanvasBoundary fallback={<CssCorridor />}>
            <Suspense fallback={null}>
              <HeroCanvas signal={signal} active={active} reduced={reduced} onReady={() => setReady(true)} />
            </Suspense>
          </CanvasBoundary>
        ) : (
          <CssCorridor />
        )}
        <div className="hero__vignette" aria-hidden="true" />
      </div>

      <div className="hero__content container">
        <div className="hero__top label">
          <span>(Studio81) — Marketing studio</span>
          <span className="hero__top-mid" data-placeholder>
            Draft headline · awaiting approval
          </span>
          <span>Scroll to enter</span>
        </div>

        <h1 id="hero-title" className="hero__title" data-placeholder>
          <span className="hero__line hero__line--1">{l1}</span>
          <span className="hero__line hero__line--2">{l2}</span>
          <span className="hero__line hero__line--3">
            <em>{l3}</em>
          </span>
        </h1>

        <div className="hero__bottom">
          <p className="hero__lead" data-placeholder>
            {draft.heroLead}
          </p>
          <div className="hero__actions">
            <Magnetic>
              <TLink to="/contact" className="pill pill--solid pill--lg">
                <Roll>Start a project</Roll>
                <span className="arrow" aria-hidden="true">
                  →
                </span>
              </TLink>
            </Magnetic>
            <TLink to="/work" className="link-line text-btn">
              See the work
            </TLink>
          </div>
          <button type="button" className="hero__cue label" onClick={() => scrollToElement('#after-hero')}>
            <span className="hero__cue-line" aria-hidden="true" />
            Scroll
          </button>
        </div>

        <p className="hero__end label" aria-hidden="true">
          Studio — eighty one
        </p>
      </div>
    </section>
  );
}
