import { useRef } from 'react';
import { cases, draft } from '../../content/site';
import { gsap, useGSAP } from '../../lib/gsap';
import { motionOn } from '../../lib/env';
import { TLink } from '../layout/Transition';
import { Eyebrow } from '../ui/Primitives';
import { CaseCard } from './CaseCard';

/*
 * Selected work. Desktop: the section pins and the cards travel horizontally, scrubbed
 * (ease none), with a progress hairline. Mobile / reduced motion: a plain vertical list.
 */
export function WorkRail({ index = '03' }: { index?: string }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (!motionOn()) return;
      const mm = gsap.matchMedia();
      mm.add('(min-width: 960px)', () => {
        const section = root.current!;
        const track = section.querySelector<HTMLElement>('.work-rail__track')!;
        const distance = () => Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
        const tween = gsap.to(track, {
          x: () => -distance(),
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: () => `+=${distance()}`,
            pin: true,
            scrub: true,
            invalidateOnRefresh: true,
          },
        });
        gsap.fromTo('.work-rail__progress i', { scaleX: 0 }, {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: { trigger: section, start: 'top top', end: () => `+=${distance()}`, scrub: true, invalidateOnRefresh: true },
        });
        // Each card's art drifts slightly against the travel for depth.
        gsap.utils.toArray<HTMLElement>('.work-rail .case-card__media .ph-art__inner').forEach((art) => {
          gsap.fromTo(art, { xPercent: 8 }, {
            xPercent: -8,
            ease: 'none',
            scrollTrigger: { trigger: art, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true },
          });
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className="work-rail theme-light" data-theme="light" aria-labelledby="work-rail-title">
      <div className="work-rail__track">
        <div className="work-rail__intro">
          <Eyebrow index={index}>Selected work</Eyebrow>
          <h2 id="work-rail-title" className="h2" data-split="chars">
            Work that <em>does the work.</em>
          </h2>
          <p className="body" data-reveal data-placeholder>
            {draft.workIntro}
          </p>
          <TLink to="/work" className="link-line" data-reveal>
            All work <span className="arrow">→</span>
          </TLink>
        </div>
        {cases.map((c, i) => (
          <div className="work-rail__item" key={c.slug} data-reveal>
            <CaseCard c={c} index={i} />
          </div>
        ))}
        <TLink to="/work" className="work-rail__more" data-cursor="Open">
          <span className="work-rail__more-label label">Archive</span>
          <span className="work-rail__more-title">
            See all <em>work</em>
          </span>
          <span className="work-rail__more-arrow" aria-hidden="true">
            →
          </span>
        </TLink>
      </div>
      <div className="work-rail__progress container" aria-hidden="true">
        <i />
      </div>
    </section>
  );
}
