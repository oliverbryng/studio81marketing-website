import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger } from '../../lib/gsap';
import { hasWebGL, prefersReducedMotion } from '../../lib/env';
import { whenVisible } from '../../lib/stage';
import type { LayoutFn, ParticleSignal } from './particles/ParticleScene';
import type { ShapeSource } from './particles/ParticleCanvas';

const ParticleCanvas = lazy(() => import('./particles/ParticleCanvas'));

const centred: LayoutFn = (vw, vh, aspect) => {
  const scale = Math.min(vw * 0.8, (vh * 0.78) / aspect);
  const p = { x: 0, y: 0, scale, rot: 0 };
  return { a: p, b: p };
};

/*
 * A particle word for inner pages ("81", "hello.", "404"): dust gathers into the word when it
 * comes into view, the pointer pushes it aside, and it lets go again as you scroll past.
 */
export function Mark3D({ text, className = '', italic = true }: { text: string; className?: string; italic?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = prefersReducedMotion();
  const signal = useRef<ParticleSignal>({ form: reduced ? 1 : 0, morph: 0, scatter: 0 }).current;
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);
  const [webgl] = useState(hasWebGL);
  const small = typeof window !== 'undefined' && window.innerWidth < 760;
  const sources: [ShapeSource] = [{ kind: 'text', text, italic, weight: 300 }];

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: '80px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!ready || !ref.current) return;
    if (reduced) {
      signal.form = 1;
      return;
    }
    let st: ScrollTrigger | undefined;
    let tw: gsap.core.Tween | undefined;
    const cancel = whenVisible(() => {
      tw = gsap.to(signal, { form: 1, duration: 2.6, ease: 'power2.inOut', delay: 0.2 });
      st = ScrollTrigger.create({
        trigger: ref.current,
        start: 'center 35%',
        end: 'bottom top',
        scrub: true,
        onUpdate: (s) => (signal.scatter = s.progress),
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
          <ParticleCanvas
            sources={sources}
            count={small ? 5000 : 9000}
            stars={small ? 500 : 1200}
            signal={signal}
            layout={centred}
            active={active}
            reduced={reduced}
            background={null}
            onReady={() => setReady(true)}
          />
        </Suspense>
      )}
    </div>
  );
}
