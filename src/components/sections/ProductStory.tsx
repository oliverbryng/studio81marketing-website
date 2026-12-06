import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '../../lib/gsap';
import { hasWebGL, motionOn, prefersReducedMotion } from '../../lib/env';
import { getLenis } from '../../lib/scroll';
import { story } from '../../content/site';
import { Eyebrow } from '../ui/Primitives';
import type { StorySignal } from '../three/story/StoryCanvas';

const StoryCanvas = lazy(() => import('../three/story/StoryCanvas'));

/*
 * What Studio81 does, shown instead of listed: one pinned 3D camera move from a product
 * alone on a plinth to that product everywhere. Captions change per chapter; the chapter
 * names on the right jump straight to a chapter.
 */
export function ProductStory({ index = '04' }: { index?: string }) {
  const root = useRef<HTMLElement>(null);
  const st = useRef<ScrollTrigger | null>(null);
  const signal = useRef<StorySignal>({ p: 0 }).current;
  const [chapter, setChapter] = useState(0);
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);
  const [webgl] = useState(hasWebGL);
  const reduced = prefersReducedMotion();
  const last = story.length - 1;

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: '200px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useGSAP(
    () => {
      if (!motionOn() || !root.current) return;
      st.current = ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: `+=${story.length * 85}%`,
        pin: true,
        scrub: 0.8,
        onUpdate: (s) => {
          signal.p = s.progress;
          setChapter(Math.min(last, Math.round(s.progress * last)));
        },
      });
      gsap.from('.story__head > *', {
        opacity: 0,
        y: 20,
        stagger: 0.08,
        duration: 0.9,
        ease: 'expo.out',
        scrollTrigger: { trigger: root.current, start: 'top 70%' },
      });
    },
    { scope: root },
  );

  useEffect(() => {
    if (ready) ScrollTrigger.refresh();
  }, [ready]);

  const jump = (i: number) => {
    const s = st.current;
    if (!s) return;
    const y = s.start + ((s.end - s.start) * i) / last + 2;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(y, { duration: 1.4 });
    else window.scrollTo({ top: y, behavior: 'smooth' });
  };

  const isStatic = reduced || !webgl;

  return (
    <section
      ref={root}
      className={`story theme-dark${isStatic ? ' is-static' : ''}`}
      data-theme="dark"
      aria-labelledby="story-title"
    >
      <div className={`story__scene${ready ? ' is-ready' : ''}`} aria-hidden="true">
        {webgl && (
          <Suspense fallback={null}>
            <StoryCanvas signal={signal} active={active} reduced={reduced} onReady={() => setReady(true)} />
          </Suspense>
        )}
        <div className="story__shade" />
      </div>

      <div className="story__ui container">
        <div className="story__head">
          <Eyebrow index={index}>In practice</Eyebrow>
          <h2 id="story-title" className="story__title">
            From product to <em>everywhere.</em>
          </h2>
        </div>

        <ol className="story__captions">
          {story.map((c, i) => (
            <li key={c.label} className={`story__caption${i === chapter ? ' is-on' : ''}`} aria-current={i === chapter ? 'step' : undefined}>
              <p className="story__label label">{c.label}</p>
              <h3 className="story__line" data-placeholder>
                {c.title} <em>{c.accent}</em>
              </h3>
              <p className="story__text" data-placeholder>
                {c.text}
              </p>
            </li>
          ))}
        </ol>

        {!isStatic && (
          <nav className="story__nav" aria-label="Chapters">
            {story.map((c, i) => (
              <button key={c.label} type="button" className={`story__chip${i === chapter ? ' is-on' : ''}`} onClick={() => jump(i)}>
                {c.label}
              </button>
            ))}
          </nav>
        )}
      </div>
    </section>
  );
}
