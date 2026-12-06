import { useRef } from 'react';
import { draft, principles, team } from '../content/site';
import { useReveals } from '../lib/useReveals';
import { usePageMeta } from '../lib/usePageMeta';
import { PageHead } from '../components/sections/PageHead';
import { Approach, ContactCta } from '../components/sections/HomeSections';
import { Eyebrow, PlaceholderArt } from '../components/ui/Primitives';
import { Mark3D } from '../components/three/Mark3D';
import { Marquee } from '../components/sections/Marquee';
import '../styles/home.css';
import '../styles/pages.css';

export function Studio() {
  const root = useRef<HTMLDivElement>(null);
  usePageMeta('Studio', 'About Studio81 Marketing: a marketing studio built on a simple idea — attention is earned, not bought.');
  useReveals(root);
  const [before, after] = draft.statement.split('attention is earned,');

  return (
    <div ref={root} className="page page--studio">
      <PageHead
        index="03"
        eyebrow="Studio"
        title={
          <>
            The <em>studio.</em>
          </>
        }
        lead={draft.studioIntro}
        leadPlaceholder
        art={<Mark3D text="81" />}
      />

      <section className="studio-statement section theme-light" data-theme="light" aria-labelledby="studio-about">
        <div className="container grid">
          <div className="studio-statement__head">
            <Eyebrow index="01">What we believe</Eyebrow>
          </div>
          <h2 id="studio-about" className="sr-only">
            What we believe
          </h2>
          <p className="statement__text studio-statement__text" data-fill data-placeholder>
            {before}
            <em>attention is earned,</em>
            {after}
          </p>
        </div>
      </section>

      <section className="principles section theme-light" data-theme="light" aria-labelledby="principles-title">
        <div className="container">
          <div className="section-head">
            <Eyebrow index="02">Principles</Eyebrow>
            <h2 id="principles-title" className="h2" data-split="chars">
              How we <em>think.</em>
            </h2>
          </div>
          <ol className="principles__list">
            {principles.map((p, i) => (
              <li key={p.title} className="principle">
                <span className="rule" data-line />
                <span className="principle__n label">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="principle__title" data-reveal data-placeholder>
                  {p.title}
                </h3>
                <p className="principle__text" data-reveal data-placeholder>
                  {p.text}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Marquee words={['Clarity', 'craft', 'honesty', 'attention']} />

      <section className="team section theme-dark" data-theme="dark" aria-labelledby="team-title">
        <div className="container">
          <div className="section-head section-head--split">
            <div className="section-head__title">
              <Eyebrow index="03">People</Eyebrow>
              <h2 id="team-title" className="h2" data-split="chars" style={{ marginTop: 28 }}>
                The <em>team.</em>
              </h2>
            </div>
            <div className="section-head__aside">
              <p className="body" data-reveal>
                Team portraits, names and roles will be added once Studio81 supplies them.
              </p>
            </div>
          </div>
          <ul className="team__grid">
            {team.map((m, i) => (
              <li key={i} className="team__member" data-reveal>
                <PlaceholderArt label="Portrait" variant={i + 2} ratio="3 / 4" />
                <p className="team__name" data-placeholder={m.placeholder || undefined}>
                  {m.name}
                </p>
                <p className="label label--muted" data-placeholder={m.placeholder || undefined}>
                  {m.role}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Approach index="04" />
      <ContactCta index="—" />
    </div>
  );
}
