import { serviceBySlug, type CaseStudy } from '../../content/site';
import { TLink } from '../layout/Transition';
import { PlaceholderArt, useTilt } from '../ui/Primitives';
import '../../styles/cards.css';

/*
 * Case card (sonat-inspired): image, client, title, description, need, services and the verified result.
 * Results stay "—" until Studio81 supplies a verified figure with source and period.
 */
export function CaseCard({ c, index, detailed = false, ratio = '4 / 5' }: { c: CaseStudy; index: number; detailed?: boolean; ratio?: string }) {
  const tilt = useTilt<HTMLAnchorElement>(6);
  const ph = c.placeholder || undefined;
  const num = String(index + 1).padStart(2, '0');
  return (
    <TLink to={`/work/${c.slug}`} ref={tilt} className="case-card" data-cursor="View">
      <div className="case-card__media">
        <PlaceholderArt label="Project image" index={num} variant={index} ratio={ratio} />
        <span className="case-card__sheen" aria-hidden="true" />
      </div>
      <div className="case-card__meta">
        <div className="case-card__row label label--muted">
          <span data-placeholder={ph}>{c.client}</span>
          <span data-placeholder={ph}>
            {c.sector} · {c.year}
          </span>
        </div>
        <h3 className="case-card__title" data-placeholder={ph}>
          {c.title}
        </h3>
        {detailed && (
          <>
            <p className="case-card__desc" data-placeholder={ph}>
              {c.summary}
            </p>
            <p className="case-card__need">
              <span className="label label--muted">Need</span>
              <span data-placeholder={ph}>{c.need}</span>
            </p>
          </>
        )}
        <ul className="tags" aria-label="Services">
          {c.services.map((slug) => (
            <li key={slug} className="tag" data-placeholder={ph}>
              {serviceBySlug(slug)?.name ?? slug}
            </li>
          ))}
        </ul>
        <div className="case-card__result">
          <span className="case-card__metric" data-placeholder={!c.result.verified || undefined}>
            {c.result.metric}
          </span>
          <span className="label label--muted" data-placeholder={!c.result.verified || undefined}>
            {c.result.label}
          </span>
        </div>
      </div>
    </TLink>
  );
}
