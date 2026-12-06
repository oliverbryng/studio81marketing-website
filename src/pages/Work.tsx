import { useMemo, useRef, useState } from 'react';
import { cases, draft, services } from '../content/site';
import { gsap, ScrollTrigger } from '../lib/gsap';
import { motionOn } from '../lib/env';
import { useReveals } from '../lib/useReveals';
import { usePageMeta } from '../lib/usePageMeta';
import { PageHead } from '../components/sections/PageHead';
import { CaseCard } from '../components/sections/CaseCard';
import { ContactCta } from '../components/sections/HomeSections';
import '../styles/home.css';
import '../styles/pages.css';

/** All work: filter by service, asymmetric editorial grid of detailed case cards. */
export function Work() {
  const root = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<string>('all');
  usePageMeta('Work', 'Selected projects by Studio81 Marketing. Every result is verified with the client before it is published.');
  useReveals(root);

  const used = useMemo(() => services.filter((s) => cases.some((c) => c.services.includes(s.slug))), []);
  const list = filter === 'all' ? cases : cases.filter((c) => c.services.includes(filter));

  const choose = (f: string) => {
    if (f === filter) return;
    const el = grid.current;
    if (!el || !motionOn()) {
      setFilter(f);
      return;
    }
    gsap.to(el, {
      opacity: 0,
      y: 16,
      duration: 0.25,
      ease: 'power2.in',
      onComplete: () => {
        setFilter(f);
        requestAnimationFrame(() => {
          gsap.fromTo(el, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out' });
          ScrollTrigger.refresh();
        });
      },
    });
  };

  return (
    <div ref={root} className="page page--work">
      <PageHead
        index="01"
        eyebrow="Work"
        title={
          <>
            Selected <em>work.</em>
          </>
        }
        lead={draft.workIntro}
        leadPlaceholder
      >
        <div className="filters" role="group" aria-label="Filter projects by service" data-reveal>
          <button type="button" className={`filter${filter === 'all' ? ' is-on' : ''}`} aria-pressed={filter === 'all'} onClick={() => choose('all')}>
            All <sup>{cases.length}</sup>
          </button>
          {used.map((s) => {
            const n = cases.filter((c) => c.services.includes(s.slug)).length;
            return (
              <button
                key={s.slug}
                type="button"
                className={`filter${filter === s.slug ? ' is-on' : ''}`}
                aria-pressed={filter === s.slug}
                onClick={() => choose(s.slug)}
                data-placeholder={s.placeholder || undefined}
              >
                {s.name} <sup>{n}</sup>
              </button>
            );
          })}
        </div>
      </PageHead>

      <section className="work-grid section theme-light" data-theme="light" aria-label="Projects">
        <div className="container">
          <p className="sr-only" aria-live="polite">
            Showing {list.length} {list.length === 1 ? 'project' : 'projects'}
          </p>
          <div ref={grid} className="work-grid__list">
            {list.map((c, i) => (
              <div key={c.slug} className={`work-grid__item work-grid__item--${i % 4}`} data-reveal>
                <CaseCard c={c} index={cases.indexOf(c)} detailed ratio={i % 4 === 1 || i % 4 === 2 ? '1 / 1' : '4 / 5'} />
              </div>
            ))}
          </div>
          <p className="work-grid__note label label--muted" data-reveal>
            Results are published only once verified with the client — source and period included.
          </p>
        </div>
      </section>

      <ContactCta index="—" />
    </div>
  );
}
