import type { RefObject } from 'react';
import { gsap, ScrollTrigger, SplitText, useGSAP, STAGGER } from './gsap';
import { motionOn } from './env';
import { whenVisible } from './stage';

/*
 * One hook for the site's standard scroll grammar, declared in markup:
 *   data-split="chars|lines|rise"  headline reveal inside line masks (chars flip from rotateX -90deg; rise = letters slide up)
 *   data-reveal                fade + rise, batched (90ms per card)
 *   data-reveal="mask"         image/art opens from the bottom, inner scales down
 *   data-line                  hairline draws left → right
 *   data-parallax="0.1"        inner element drifts with scroll (scrubbed)
 *   data-fill                  words fill from 18% to 100% as you read (scrubbed)
 *   data-delay="0.2"           extra delay for split/reveal
 * Everything waits for the stage (loader / curtain) and is skipped for reduced motion.
 */
export function useReveals(scope: RefObject<HTMLElement | null>, deps: unknown[] = []) {
  useGSAP(
    (_ctx, contextSafe) => {
      const root = scope.current;
      if (!root || !motionOn() || !contextSafe) return;

      const run = contextSafe(() => {
        const q = <T extends Element = HTMLElement>(sel: string) => Array.from(root.querySelectorAll<T & Element>(sel)) as T[];
        const delayOf = (el: Element) => parseFloat(el.getAttribute('data-delay') || '0') || 0;

        // Headlines
        q<HTMLElement>('[data-split]').forEach((el) => {
          const mode = el.dataset.split === 'lines' ? 'lines' : el.dataset.split === 'rise' ? 'rise' : 'chars';
          SplitText.create(el, {
            type: mode === 'lines' ? 'lines' : 'lines,words,chars',
            mask: 'lines',
            autoSplit: true,
            linesClass: 'split-line',
            onSplit(self) {
              gsap.set(el, { visibility: 'visible' });
              if (mode === 'rise') {
                // display titles: letters rise out of their line, one after another
                return gsap.from(self.chars, {
                  yPercent: 110,
                  duration: 1.2,
                  ease: 'expo.out',
                  stagger: 0.025,
                  delay: delayOf(el),
                  scrollTrigger: { trigger: el, start: 'top 85%', once: true },
                });
              }
              if (mode === 'chars') {
                gsap.set(self.lines, { perspective: 800 });
                return gsap.from(self.chars, {
                  yPercent: 105,
                  rotateX: -90,
                  transformOrigin: '50% 100%',
                  duration: 1,
                  stagger: STAGGER.char,
                  delay: delayOf(el),
                  scrollTrigger: { trigger: el, start: 'top 88%', once: true },
                });
              }
              return gsap.from(self.lines, {
                yPercent: 105,
                duration: 1,
                stagger: STAGGER.line * 1.5,
                delay: delayOf(el),
                scrollTrigger: { trigger: el, start: 'top 90%', once: true },
              });
            },
          });
        });

        // Fade + rise, batched so siblings stagger together
        const fades = q<HTMLElement>('[data-reveal]:not([data-reveal="mask"])');
        if (fades.length) {
          gsap.set(fades, { y: 36 });
          ScrollTrigger.batch(fades, {
            start: 'top 92%',
            once: true,
            onEnter: (batch) =>
              gsap.to(batch, {
                opacity: 1,
                y: 0,
                duration: 0.9,
                stagger: STAGGER.card,
                delay: delayOf(batch[0]),
                overwrite: true,
              }),
          });
        }

        // Masked art
        q<HTMLElement>('[data-reveal="mask"]').forEach((el) => {
          const inner = el.querySelector('[data-mask-inner]');
          const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 88%', once: true }, delay: delayOf(el) });
          tl.to(el, { clipPath: 'inset(0% 0 0 0)', duration: 1.2, ease: 'expo.inOut' });
          if (inner) tl.from(inner, { scale: 1.3, duration: 1.6, ease: 'expo.out' }, 0);
        });

        // Hairlines
        q<HTMLElement>('[data-line]').forEach((el) => {
          gsap.to(el, {
            scaleX: 1,
            duration: 1.2,
            ease: 'expo.inOut',
            delay: delayOf(el),
            scrollTrigger: { trigger: el, start: 'top 94%', once: true },
          });
        });

        // Parallax
        q<HTMLElement>('[data-parallax]').forEach((el) => {
          const amt = parseFloat(el.dataset.parallax || '0.1');
          gsap.fromTo(
            el,
            { yPercent: -amt * 100 },
            {
              yPercent: amt * 100,
              ease: 'none',
              scrollTrigger: { trigger: el.parentElement || el, start: 'top bottom', end: 'bottom top', scrub: true },
            },
          );
        });

        // Word fill
        q<HTMLElement>('[data-fill]').forEach((el) => {
          SplitText.create(el, {
            type: 'words', // words don't depend on line breaks, so no re-split on resize/fonts
            onSplit(self) {
              return gsap.fromTo(
                self.words,
                { opacity: 0.16 },
                {
                  opacity: 1,
                  ease: 'none',
                  stagger: 0.1,
                  scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 55%', scrub: true },
                },
              );
            },
          });
        });

        ScrollTrigger.refresh();
      });

      // Build the triggers only once the fonts are in and the page's own (pinned, timeline) triggers
      // have had a frame to measure. Creating split-text triggers while others are still unmeasured
      // let a reload crash inside ScrollTrigger.refresh().
      let cancelled = false;
      let raf = 0;
      const later = () => {
        raf = requestAnimationFrame(() => {
          (document.fonts?.ready ?? Promise.resolve()).then(() => {
            if (!cancelled) raf = requestAnimationFrame(() => !cancelled && run());
          });
        });
      };
      const stop = whenVisible(later);
      return () => {
        cancelled = true;
        cancelAnimationFrame(raf);
        stop();
      };
    },
    { scope, dependencies: deps, revertOnUpdate: true },
  );
}
