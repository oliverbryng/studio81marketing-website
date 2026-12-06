import { useRef } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '../../lib/gsap';
import { motionOn } from '../../lib/env';

/*
 * "studio — eighty one —" in giant Fraunces, filled and outlined alternating.
 * Base drift 40s per loop; scroll velocity speeds it up, flips its direction and skews it (max 8deg).
 */
export function Marquee({ words = ['Studio', 'eighty one'] }: { words?: string[] }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!motionOn()) return;
      const track = root.current!.querySelector('.marquee__track')!;
      const loop = gsap.to(track, { xPercent: -50, ease: 'none', duration: 40, repeat: -1 });
      const proxy = { skew: 0 };
      const setSkew = gsap.quickSetter(track, 'skewX', 'deg');
      const clamp = gsap.utils.clamp(-8, 8);
      let dir = 1;
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: (self) => (self.isActive ? loop.play() : loop.pause()),
        onUpdate: (self) => {
          const v = self.getVelocity();
          dir = self.direction;
          const boost = Math.min(5, Math.abs(v) / 400);
          gsap.fromTo(loop, { timeScale: dir * (1 + boost) }, { timeScale: dir, duration: 1.2, ease: 'power3.out', overwrite: true });
          const skew = clamp(v / -300);
          if (Math.abs(skew) > Math.abs(proxy.skew)) {
            proxy.skew = skew;
            gsap.to(proxy, { skew: 0, duration: 0.8, ease: 'power3.out', overwrite: true, onUpdate: () => setSkew(proxy.skew) });
          }
        },
      });
    },
    { scope: root },
  );

  const group = (copy: number) => (
    <div className="marquee__group" key={copy} aria-hidden={copy > 0 ? true : undefined}>
      {[0, 1].map((rep) =>
        words.map((w, i) => (
          <span key={`${rep}-${i}`} className="marquee__item">
            <span className={i % 2 ? 'marquee__word marquee__word--outline' : 'marquee__word'}>{w}</span>
            <span className="marquee__dash" aria-hidden="true">
              —
            </span>
          </span>
        )),
      )}
    </div>
  );

  return (
    <div ref={root} className="marquee theme-dark" data-theme="dark">
      <p className="sr-only">{words.join(' ')}</p>
      <div className="marquee__track" aria-hidden="true">
        {group(0)}
        {group(1)}
      </div>
    </div>
  );
}
