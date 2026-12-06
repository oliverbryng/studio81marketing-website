import { useRef } from 'react';
import { nav } from '../content/site';
import { useReveals } from '../lib/useReveals';
import { usePageMeta } from '../lib/usePageMeta';
import { TLink } from '../components/layout/Transition';
import { Mark3D } from '../components/three/Mark3D';
import '../styles/pages.css';

export function NotFound() {
  const root = useRef<HTMLDivElement>(null);
  usePageMeta('Page not found');
  useReveals(root);
  return (
    <div ref={root} className="page page--404 theme-dark" data-theme="dark">
      <section className="nf container">
        <Mark3D className="nf__art" text="404" />
        <p className="label label--muted" data-reveal>
          Error 404
        </p>
        <h1 className="display nf__title" data-split="chars">
          Nothing <em>here.</em>
        </h1>
        <p className="lead nf__lead" data-reveal>
          The page you were looking for has moved or never existed. Try one of these instead.
        </p>
        <ul className="nf__links" data-reveal>
          <li>
            <TLink to="/" className="pill pill--solid">
              Back home
            </TLink>
          </li>
          {nav.map((n) => (
            <li key={n.to}>
              <TLink to={n.to} className="pill pill--ghost">
                {n.label}
              </TLink>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
