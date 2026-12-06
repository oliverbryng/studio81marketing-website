import { useRef } from 'react';
import { approach, draft, site } from '../../content/site';
import { gsap, ScrollTrigger, useGSAP } from '../../lib/gsap';
import { motionOn } from '../../lib/env';
import { TLink } from '../layout/Transition';
import { Eyebrow, Magnetic, PlaceholderArt, useTilt } from '../ui/Primitives';
import { ServiceAccordion } from './ServiceAccordion';
import { Roll } from '../ui/Roll';

/** Studio statement — words fill in as you read (scrubbed), framed art tilts toward the pointer. */
export function Statement() {
  const tilt = useTilt<HTMLDivElement>(6);
  const [before, after] = draft.statement.split('attention is earned,');
  return (
    <section className="statement section theme-light" data-theme="light" id="after-hero" aria-labelledby="statement-title">
      <div className="container grid statement__grid">
        <div className="statement__head">
          <Eyebrow index="01">The studio</Eyebrow>
        </div>
        <h2 id="statement-title" className="sr-only">
          About Studio81
        </h2>
        <p className="statement__text" data-fill data-placeholder>
          {before}
          <em>attention is earned,</em>
          {after}
        </p>
        <div className="statement__art" data-reveal="mask">
          <div ref={tilt} className="statement__tilt">
            <PlaceholderArt label="Studio image" index="81" ratio="4 / 5" variant={1} />
          </div>
        </div>
        <div className="statement__aside">
          <span className="rule" data-line />
          <p className="body" data-reveal data-placeholder>
            {draft.studioIntro}
          </p>
          <TLink to="/studio" className="link-line" data-reveal>
            About the studio <span className="arrow">→</span>
          </TLink>
        </div>
      </div>
    </section>
  );
}

export function ServicesSection() {
  return (
    <section className="services-home section theme-dark" data-theme="dark" aria-labelledby="services-title">
      <div className="container">
        <div className="section-head section-head--split">
          <div className="section-head__title">
            <Eyebrow index="02">Services</Eyebrow>
            <h2 id="services-title" className="h2" data-split="chars" style={{ marginTop: 28 }}>
              What we <em>do.</em>
            </h2>
          </div>
          <div className="section-head__aside">
            <p className="body" data-reveal data-placeholder>
              {draft.servicesIntro}
            </p>
            <TLink to="/services" className="link-line" data-reveal>
              All services <span className="arrow">→</span>
            </TLink>
          </div>
        </div>
        <ServiceAccordion />
      </div>
    </section>
  );
}

/** How we work — DRAFT process, numbered, hairlines draw in. */
/*
 * How we work — four verbs, set huge. As you read down the right column, the verb you are
 * on lights up on the left (sticky on desktop). No numbered boxes, no rules.
 */
export function Approach({ index = '04' }: { index?: string }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const words = gsap.utils.toArray<HTMLElement>('.approach__word', el);
      gsap.utils.toArray<HTMLElement>('.approach__item', el).forEach((item, i) => {
        ScrollTrigger.create({
          trigger: item,
          start: 'top center',
          end: 'bottom center',
          onToggle: (self) => {
            words[i]?.classList.toggle('is-on', self.isActive);
            item.classList.toggle('is-on', self.isActive);
          },
        });
      });
    },
    { scope: root },
  );
  return (
    <section ref={root} className="approach section theme-dark" data-theme="dark" aria-labelledby="approach-title">
      <div className="container approach__grid">
        <div className="approach__aside">
          <Eyebrow index={index}>How we work</Eyebrow>
          <h2 id="approach-title" className="sr-only">
            How we work
          </h2>
          <p className="approach__words" aria-hidden="true">
            {approach.map((s) => (
              <span key={s.n} className="approach__word" data-placeholder>
                {s.title}.
              </span>
            ))}
          </p>
        </div>
        <ol className="approach__list">
          {approach.map((s) => (
            <li key={s.n} className="approach__item">
              <h3 className="approach__title" data-placeholder>
                {s.title}
              </h3>
              <p className="approach__text" data-placeholder>
                {s.text}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** "Let's talk." scales up with scroll; 168px round magnetic CTA. */
export function ContactCta({ index = '05' }: { index?: string }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      if (!motionOn()) return;
      gsap.fromTo(
        '.cta__title',
        { scale: 0.62, yPercent: 20 },
        {
          scale: 1,
          yPercent: 0,
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'center 60%', scrub: true },
        },
      );
    },
    { scope: root },
  );
  return (
    <section ref={root} className="cta section theme-light" data-theme="light" aria-labelledby="cta-title">
      <div className="container">
        <Eyebrow index={index}>Contact</Eyebrow>
        <h2 id="cta-title" className="cta__title">
          Let’s <em>talk.</em>
        </h2>
        <div className="cta__row">
          <p className="lead" data-reveal data-placeholder>
            {draft.contactLead}
          </p>
          <div className="cta__button" data-reveal>
            <Magnetic>
              <TLink to="/contact" className="pill pill--solid pill--xl">
                <Roll>Start a project</Roll>
                <span className="arrow" aria-hidden="true">
                  →
                </span>
              </TLink>
            </Magnetic>
          </div>
          <div className="cta__direct" data-reveal>
            <span className="label label--muted">Or write directly</span>
            <a className="link-line cta__email" href={site.email.href} data-placeholder>
              {site.email.label}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
