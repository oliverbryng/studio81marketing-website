import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { draft } from '../../content/site';
import { gsap, ScrollTrigger, SplitText, useGSAP } from '../../lib/gsap';
import { hasWebGL, motionOn, prefersReducedMotion } from '../../lib/env';
import { whenVisible } from '../../lib/stage';
import { TLink } from '../layout/Transition';
import { Magnetic } from '../ui/Primitives';
import { Roll } from '../ui/Roll';
import type { HeroSignal } from '../three/HeroCanvas';

const HeroCanvas = lazy(() => import('../three/HeroCanvas'));

/** If WebGL fails for any reason, show the logo as a still image instead. */
class CanvasBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function StillMark() {
  return (
    <div className="hero__fallback" aria-hidden="true">
      <img src={`${import.meta.env.BASE_URL}brand/studio81-logo-white.png`} alt="" width={900} height={360} />
    </div>
  );
}

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const reduced = prefersReducedMotion();
  const signal = useRef<HeroSignal>({ intro: reduced ? 1 : 0, scroll: 0 }).current;
  const [active, setActive] = useState(true);
  const [ready, setReady] = useState(false);
  const [webgl] = useState(hasWebGL);
  const [l1, l2, l3] = draft.heroLines;

  // Only render the 3D scene while the hero is on screen and the tab is visible.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let onScreen = true;
    const update = () => setActive(onScreen && document.visibilityState === 'visible');
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      update();
    });
    io.observe(el);
    document.addEventListener('visibilitychange', update);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  useGSAP(
    (_c, contextSafe) => {
      const el = root.current;
      if (!el || !contextSafe || !motionOn()) return;

      // Scroll: pin, the copy steps aside, the glass turns to centre stage under a sweeping light.
      gsap
        .timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: el, start: 'top top', end: '+=150%', pin: true, scrub: 0.6 },
        })
        .to('.hero__title', { xPercent: -8, yPercent: -10, opacity: 0, filter: 'blur(10px)', ease: 'power2.in', duration: 0.32 }, 0)
        .to('.hero__top, .hero__bottom', { opacity: 0, y: -30, ease: 'power1.in', duration: 0.24 }, 0)
        .to(signal, { scroll: 1, ease: 'none', duration: 0.8 }, 0.08)
        .fromTo('.hero__end', { opacity: 0, y: 20 }, { opacity: 1, y: 0, ease: 'power2.out', duration: 0.16 }, 0.8)
        .to({}, { duration: 0.04 }, 0.96);

      // Copy entrance, once the loader / curtain has gone.
      const intro = contextSafe(() => {
        const split = SplitText.create('.hero__title', { type: 'words,chars', charsClass: 'hero__char' });
        gsap.set('.hero__title', { visibility: 'visible' });
        gsap
          .timeline({ defaults: { ease: 'expo.out' } })
          .from(split.chars, { yPercent: 110, duration: 1.2, stagger: 0.016 }, 0.1)
          .from('.hero__top > *', { opacity: 0, y: 14, duration: 0.8, stagger: 0.06 }, 0.3)
          .from('.hero__bottom > *', { opacity: 0, y: 24, duration: 0.9, stagger: 0.08 }, 0.55);
      });
      return whenVisible(intro);
    },
    { scope: root },
  );

  // The glass rises into the light once the canvas has drawn and the page is on stage.
  useEffect(() => {
    if (!ready) return;
    ScrollTrigger.refresh();
    if (reduced) {
      signal.intro = 1;
      return;
    }
    let tw: gsap.core.Tween | undefined;
    const cancel = whenVisible(() => {
      tw = gsap.to(signal, { intro: 1, duration: 2.6, ease: 'power2.out', delay: 0.1 });
    });
    return () => {
      cancel();
      tw?.kill();
    };
  }, [ready, reduced, signal]);

  return (
    <section ref={root} className="hero theme-dark" data-theme="dark" aria-labelledby="hero-title">
      <div className={`hero__scene${ready || !webgl ? ' is-ready' : ''}`}>
        {webgl ? (
          <CanvasBoundary fallback={<StillMark />}>
            <Suspense fallback={null}>
              <HeroCanvas signal={signal} active={active} reduced={reduced} onReady={() => setReady(true)} />
            </Suspense>
          </CanvasBoundary>
        ) : (
          <StillMark />
        )}
        <div className="hero__vignette" aria-hidden="true" />
      </div>

      <div className="hero__content container">
        <div className="hero__top label">
          <span>(Studio81) — Marketing studio</span>
          <span className="hero__top-mid" data-placeholder>
            Draft headline · awaiting approval
          </span>
          <span>Scroll</span>
        </div>

        <h1 id="hero-title" className="hero__title" data-placeholder>
          <span className="hero__line">{l1}</span>
          <span className="hero__line">{l2}</span>
          <span className="hero__line">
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
        </div>

        <p className="hero__end label" aria-hidden="true">
          Studio — eighty one
        </p>
      </div>
    </section>
  );
}
