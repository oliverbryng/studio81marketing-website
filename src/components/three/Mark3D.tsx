import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger } from '../../lib/gsap';
import { hasWebGL, prefersReducedMotion } from '../../lib/env';
import { whenVisible } from '../../lib/stage';
import type { GlassSignal } from './glass/GlassCanvas';

const GlassCanvas = lazy(() => import('./glass/GlassCanvas'));

/*
 * A word in optical glass for inner pages ("81", "hello.", "404"): it rises into the light
 * when it comes into view, leans toward the pointer, and swings as you scroll past.
 */
export function Mark3D({ text, className = '' }: { text: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = prefersReducedMotion();
  const signal = useRef<GlassSignal>({ intro: reduced ? 1 : 0, scroll: 0 }).current;
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);
  const [webgl] = useState(hasWebGL);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let onScreen = false;
    const update = () => setActive(onScreen && document.visibilityState === 'visible');
    const io = new IntersectionObserver(
      ([e]) => {
        onScreen = e.isIntersecting;
        update();
      },
      { rootMargin: '80px' },
    );
    io.observe(el);
    document.addEventListener('visibilitychange', update);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  useEffect(() => {
    if (!ready || !ref.current || reduced) return;
    let st: ScrollTrigger | undefined;
    let tw: gsap.core.Tween | undefined;
    const cancel = whenVisible(() => {
      tw = gsap.to(signal, { intro: 1, duration: 2.4, ease: 'power2.out', delay: 0.15 });
      st = ScrollTrigger.create({
        trigger: ref.current,
        start: 'top 60%',
        end: 'bottom top',
        scrub: 0.6,
        onUpdate: (s) => (signal.scroll = s.progress),
      });
    });
    return () => {
      cancel();
      tw?.kill();
      st?.kill();
    };
  }, [ready, reduced, signal]);

  return (
    <div ref={ref} className={`mark3d${ready ? ' is-ready' : ''} ${className}`} aria-hidden="true">
      {webgl && (
        <Suspense fallback={null}>
          <GlassCanvas text={text} layout="block" signal={signal} active={active} reduced={reduced} onReady={() => setReady(true)} />
        </Suspense>
      )}
    </div>
  );
}
