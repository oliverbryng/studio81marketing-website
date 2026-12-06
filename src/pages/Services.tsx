import { useRef, useState } from 'react';
import { draft, services } from '../content/site';
import { useGSAP, ScrollTrigger } from '../lib/gsap';
import { useReveals } from '../lib/useReveals';
import { usePageMeta } from '../lib/usePageMeta';
import { scrollToElement } from '../lib/scroll';
import { PageHead, useHashScroll } from '../components/sections/PageHead';
import { Approach, ContactCta } from '../components/sections/HomeSections';
import { TLink } from '../components/layout/Transition';
import { PlaceholderArt } from '../components/ui/Primitives';
import '../styles/home.css';
import '../styles/pages.css';

/*
 * Services in full (ourownbrand-inspired hierarchy): a sticky index on the left, one detailed
 * block per service on the right. Structure is fixed by the brief; content is placeholder.
 */
export function Services() {
  const root = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(services[0].slug);
  usePageMeta('Services', 'What Studio81 Marketing does: the problem each service solves, what is included and what you receive.');
  useReveals(root);
  useHashScroll();

  useGSAP(
    () => {
      services.forEach((s) => {
        ScrollTrigger.create({
          trigger: `#${s.slug}`,
          start: 'top 45%',
          end: 'bottom 45%',
          onToggle: (self) => self.isActive && setCurrent(s.slug),
        });
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="page page--services">
      <PageHead
        index="02"
        eyebrow="Services"
        title={
          <>
            Services, <em>in full.</em>
          </>
        }
        lead={draft.servicesIntro}
        leadPlaceholder
      >
        <p className="label label--muted" data-reveal>
          {String(services.length).padStart(2, '0')} services · Each one starts with a conversation
        </p>
      </PageHead>

      <section className="svc-detail section theme-light" data-theme="light" aria-label="All services">
        <div className="container svc-detail__grid">
          <nav className="svc-index" aria-label="Services on this page">
            <p className="label label--muted">Index</p>
            <ol>
              {services.map((s) => (
                <li key={s.slug}>
                  <a
                    href={`#${s.slug}`}
                    className={`svc-index__link${current === s.slug ? ' is-current' : ''}`}
                    aria-current={current === s.slug ? 'location' : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      history.replaceState(null, '', `#${s.slug}`);
                      scrollToElement(`#${s.slug}`, -96);
                    }}
                  >
                    <span className="label">{s.number}</span>
                    <span data-placeholder={s.placeholder || undefined}>{s.name}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="svc-blocks">
            {services.map((s, i) => (
              <article key={s.slug} id={s.slug} className="svc-block" aria-labelledby={`${s.slug}-title`}>
                <span className="rule" data-line />
                <div className="svc-block__head">
                  <span className="svc-block__num" data-reveal>
                    {s.number}
                  </span>
                  <div>
                    <p className="label label--muted" data-reveal data-placeholder={s.placeholder || undefined}>
                      {s.category}
                    </p>
                    <h2 id={`${s.slug}-title`} className="h2 svc-block__title" data-split="chars" data-placeholder={s.placeholder || undefined}>
                      {s.name}
                    </h2>
                  </div>
                </div>
                <p className="svc-block__intro lead" data-reveal data-placeholder={s.placeholder || undefined}>
                  {s.intro}
                </p>
                <div className="svc-block__art" data-reveal="mask">
                  <PlaceholderArt label="Service image" index={s.number} variant={i + 1} ratio="16 / 9" />
                </div>
                <dl className="svc-block__facts">
                  <div data-reveal>
                    <dt className="label label--muted">The problem</dt>
                    <dd data-placeholder={s.placeholder || undefined}>{s.problem}</dd>
                  </div>
                  <div data-reveal>
                    <dt className="label label--muted">What you receive</dt>
                    <dd data-placeholder={s.placeholder || undefined}>{s.receive}</dd>
                  </div>
                  <div data-reveal>
                    <dt className="label label--muted">What’s included</dt>
                    <dd>
                      <ul className="svc__list">
                        {s.included.map((x, k) => (
                          <li key={k} data-placeholder={s.placeholder || undefined}>
                            {x}
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                  <div data-reveal>
                    <dt className="label label--muted">Deliverables</dt>
                    <dd>
                      <ul className="svc__list">
                        {s.deliverables.map((x, k) => (
                          <li key={k} data-placeholder={s.placeholder || undefined}>
                            {x}
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                </dl>
                <TLink to={`/contact?service=${s.slug}`} className="pill pill--ghost svc-block__cta" data-reveal>
                  Discuss {s.name.toLowerCase()} <span className="arrow">→</span>
                </TLink>
              </article>
            ))}
          </div>
        </div>
      </section>

      <Approach index="—" />
      <ContactCta index="—" />
    </div>
  );
}
