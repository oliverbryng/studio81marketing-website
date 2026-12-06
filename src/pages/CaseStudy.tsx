import { useRef } from 'react';
import { useParams } from 'react-router-dom';
import { caseBySlug, cases, serviceBySlug } from '../content/site';
import { useReveals } from '../lib/useReveals';
import { usePageMeta } from '../lib/usePageMeta';
import { TLink } from '../components/layout/Transition';
import { Eyebrow, PlaceholderArt } from '../components/ui/Primitives';
import { NotFound } from './NotFound';
import '../styles/pages.css';

/** Case study template: meta, hero image, the need, what we did, verified result, gallery, next case. */
export function CaseStudyPage() {
  const { slug = '' } = useParams();
  const c = caseBySlug(slug);
  const root = useRef<HTMLDivElement>(null);
  usePageMeta(c ? `${c.title} — ${c.client}` : 'Not found', c?.summary);
  useReveals(root, [slug]);

  if (!c) return <NotFound />;

  const i = cases.indexOf(c);
  const num = String(i + 1).padStart(2, '0');
  const next = cases[(i + 1) % cases.length];
  const ph = c.placeholder || undefined;

  return (
    <div ref={root} className="page page--case">
      <header className="case-head theme-dark" data-theme="dark">
        <div className="container">
          <div className="case-head__top">
            <TLink to="/work" className="link-line label">
              ← All work
            </TLink>
            <span className="label label--muted">
              Case {num} / {String(cases.length).padStart(2, '0')}
            </span>
          </div>
          <p className="label label--muted case-head__client" data-reveal data-placeholder={ph}>
            {c.client}
          </p>
          <h1 className="display case-head__title" data-split="chars" data-placeholder={ph}>
            {c.title}
          </h1>
          <dl className="case-meta">
            <div data-reveal>
              <dt className="label label--muted">Client</dt>
              <dd data-placeholder={ph}>{c.client}</dd>
            </div>
            <div data-reveal>
              <dt className="label label--muted">Sector</dt>
              <dd data-placeholder={ph}>{c.sector}</dd>
            </div>
            <div data-reveal>
              <dt className="label label--muted">Year</dt>
              <dd data-placeholder={ph}>{c.year}</dd>
            </div>
            <div data-reveal>
              <dt className="label label--muted">Services</dt>
              <dd>
                <ul className="case-meta__svcs">
                  {c.services.map((s) => (
                    <li key={s}>
                      <TLink to={`/services#${s}`} className="link-line" data-placeholder={ph}>
                        {serviceBySlug(s)?.name ?? s}
                      </TLink>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
        </div>
        <div className="case-hero container" data-reveal="mask">
          <div className="case-hero__parallax" data-parallax="0.06">
            <PlaceholderArt label="Hero image" index={num} variant={i} ratio="16 / 9" />
          </div>
        </div>
      </header>

      <section className="case-body section theme-light" data-theme="light">
        <div className="container">
          <p className="case-summary" data-fill data-placeholder={ph}>
            {c.summary}
          </p>

          <div className="case-split">
            <Eyebrow index="01">The need</Eyebrow>
            <p className="case-split__text" data-reveal data-placeholder={ph}>
              {c.need}
            </p>
          </div>
          <div className="case-split">
            <Eyebrow index="02">What we did</Eyebrow>
            <p className="case-split__text" data-reveal data-placeholder={ph}>
              {c.approach}
            </p>
          </div>

          <div className={`case-gallery case-gallery--${c.gallery}`}>
            {Array.from({ length: c.gallery }, (_, k) => (
              <div key={k} className="case-gallery__item" data-reveal="mask">
                <PlaceholderArt label={`Project image ${k + 1}`} variant={i + k + 1} ratio={k === 0 ? '16 / 10' : '4 / 5'} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="case-result section theme-dark" data-theme="dark" aria-labelledby="result-title">
        <div className="container case-result__grid">
          <Eyebrow index="03">Result</Eyebrow>
          <h2 id="result-title" className="sr-only">
            Result
          </h2>
          <p className="case-result__metric" data-reveal data-placeholder={!c.result.verified || undefined}>
            {c.result.metric}
          </p>
          <div className="case-result__copy" data-reveal>
            <p className="label" data-placeholder={!c.result.verified || undefined}>
              {c.result.label}
            </p>
            {!c.result.verified && (
              <p className="body">Awaiting a verified figure from the client. Nothing is published here until it is confirmed.</p>
            )}
          </div>
        </div>
      </section>

      <TLink to={`/work/${next.slug}`} className="next-case theme-light" data-theme="light" data-cursor="Next">
        <span className="container next-case__inner">
          <span className="label label--muted">Next case</span>
          <span className="next-case__title" data-placeholder={next.placeholder || undefined}>
            {next.title}
          </span>
          <span className="next-case__arrow" aria-hidden="true">
            →
          </span>
        </span>
      </TLink>
    </div>
  );
}
