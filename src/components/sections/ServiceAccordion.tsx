import { useId, useRef, useState } from 'react';
import { services, type Service } from '../../content/site';
import { gsap, useGSAP } from '../../lib/gsap';
import { hasFinePointer, motionOn } from '../../lib/env';
import { TLink } from '../layout/Transition';
import { PlaceholderArt } from '../ui/Primitives';

function Row({ s, open, onToggle, onHover }: { s: Service; open: boolean; onToggle: () => void; onHover: (n: string | null) => void }) {
  const id = useId();
  const btn = `${id}-btn`;
  const panel = `${id}-panel`;
  return (
    <li className={`svc${open ? ' is-open' : ''}`} data-reveal>
      <h3 className="svc__h">
        <button
          id={btn}
          type="button"
          className="svc__head"
          aria-expanded={open}
          aria-controls={panel}
          onClick={onToggle}
          onPointerEnter={() => onHover(s.number)}
          onPointerLeave={() => onHover(null)}
          data-cursor={open ? 'Close' : 'Open'}
        >
          <span className="svc__num label">{s.number}</span>
          <span className="svc__name" data-placeholder={s.placeholder || undefined}>
            {s.name}
          </span>
          <span className="svc__cat label" data-placeholder={s.placeholder || undefined}>
            {s.category}
          </span>
          <span className="svc__toggle" aria-hidden="true">
            <i />
            <i />
          </span>
        </button>
      </h3>
      <div id={panel} className="svc__panel" role="region" aria-labelledby={btn} inert={!open}>
        <div className="svc__panel-clip">
          <div className="svc__body">
            <p className="svc__intro" data-placeholder={s.placeholder || undefined}>
              {s.intro}
            </p>
            <dl className="svc__facts">
              <div>
                <dt className="label label--muted">The problem</dt>
                <dd data-placeholder={s.placeholder || undefined}>{s.problem}</dd>
              </div>
              <div>
                <dt className="label label--muted">What’s included</dt>
                <dd>
                  <ul className="svc__list">
                    {s.included.map((x, i) => (
                      <li key={i} data-placeholder={s.placeholder || undefined}>
                        {x}
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
              <div>
                <dt className="label label--muted">What you receive</dt>
                <dd data-placeholder={s.placeholder || undefined}>{s.receive}</dd>
              </div>
              <div>
                <dt className="label label--muted">Deliverables</dt>
                <dd>
                  <ul className="svc__list">
                    {s.deliverables.map((x, i) => (
                      <li key={i} data-placeholder={s.placeholder || undefined}>
                        {x}
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            </dl>
            <TLink to={`/services#${s.slug}`} className="link-line svc__more">
              Service details <span className="arrow">→</span>
            </TLink>
          </div>
        </div>
      </div>
    </li>
  );
}

/*
 * Numbered services with +/− (structure FIXED by the brief). Keyboard: native buttons, aria-expanded,
 * regions. Hover: ink sweeps up and the row inverts; a preview card follows the pointer (desktop).
 */
export function ServiceAccordion({ list = services }: { list?: Service[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const pos = useRef<{ x: (v: number) => void; y: (v: number) => void } | null>(null);

  useGSAP(
    (_c, contextSafe) => {
      if (!hasFinePointer() || !motionOn() || !contextSafe || !preview.current) return;
      const x = gsap.quickTo(preview.current, 'x', { duration: 0.7, ease: 'power3.out' });
      const y = gsap.quickTo(preview.current, 'y', { duration: 0.7, ease: 'power3.out' });
      pos.current = { x, y };
      const move = contextSafe((e: PointerEvent) => {
        x(e.clientX + 28);
        y(e.clientY - 120);
      });
      const el = root.current!;
      el.addEventListener('pointermove', move);
      return () => el.removeEventListener('pointermove', move);
    },
    { scope: root },
  );

  const showPreview = hover !== null && hover !== list.find((s) => s.slug === open)?.number;

  return (
    <div ref={root} className="svc-list-wrap">
      <ul className="svc-list">
        {list.map((s) => (
          <Row
            key={s.slug}
            s={s}
            open={open === s.slug}
            onToggle={() => setOpen((o) => (o === s.slug ? null : s.slug))}
            onHover={setHover}
          />
        ))}
      </ul>
      <div ref={preview} className={`svc-preview${showPreview ? ' is-visible' : ''}`} aria-hidden="true">
        <div className="svc-preview__card">
          {list.map((s, i) => (
            <div key={s.slug} className={`svc-preview__slide${hover === s.number ? ' is-current' : ''}`}>
              <PlaceholderArt label="Service image" index={s.number} variant={i} ratio="4 / 5" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
