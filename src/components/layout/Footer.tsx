import { useRef } from 'react';
import { nav, site } from '../../content/site';
import { gsap, useGSAP } from '../../lib/gsap';
import { motionOn } from '../../lib/env';
import { scrollToTop } from '../../lib/scroll';
import { TLink } from './Transition';
import { Ext, Socials } from '../ui/Primitives';
import { Roll } from '../ui/Roll';

export function Footer({ inert }: { inert?: boolean }) {
  const root = useRef<HTMLElement>(null);

  // The real logo, full width, opens upward as the footer arrives.
  useGSAP(
    () => {
      if (!motionOn()) return;
      gsap.fromTo(
        '.footer__logo',
        { clipPath: 'inset(100% 0% 0% 0%)' },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          ease: 'none',
          scrollTrigger: { trigger: '.footer__logo-wrap', start: 'top bottom', end: 'bottom bottom', scrub: true },
        },
      );
      gsap.fromTo(
        '.footer__logo img',
        { yPercent: 35, scale: 1.08 },
        {
          yPercent: 0,
          scale: 1,
          ease: 'none',
          scrollTrigger: { trigger: '.footer__logo-wrap', start: 'top bottom', end: 'bottom bottom', scrub: true },
        },
      );
    },
    { scope: root },
  );

  const year = new Date().getFullYear();

  return (
    <footer ref={root} className="footer theme-dark" data-theme="dark" inert={inert}>
      <div className="container">
        <div className="footer__top grid">
          <div className="footer__intro">
            <p className="label label--muted">Studio81 Marketing</p>
            <p className="footer__line">
              Have a brand that deserves <em>attention?</em>
            </p>
            <TLink to="/contact" className="link-line footer__cta">
              Start a project <span className="arrow">→</span>
            </TLink>
          </div>

          <nav className="footer__col" aria-label="Footer">
            <p className="label label--muted">Pages</p>
            <ul>
              <li>
                <TLink to="/">
                  <Roll>Home</Roll>
                </TLink>
              </li>
              {nav.map((n) => (
                <li key={n.to}>
                  <TLink to={n.to}>
                    <Roll>{n.label}</Roll>
                  </TLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="footer__col">
            <p className="label label--muted">Contact</p>
            <ul>
              <li>
                <a href={site.email.href} data-placeholder>
                  {site.email.label}
                </a>
              </li>
              <li>
                <a href={site.phone.href} data-placeholder>
                  {site.phone.label}
                </a>
              </li>
              <li data-placeholder>{site.location.label}</li>
            </ul>
          </div>

          <div className="footer__col">
            <p className="label label--muted">Follow</p>
            <Socials />
          </div>
        </div>
      </div>

      <div className="footer__logo-wrap container">
        <div className="footer__logo">
          <img src={`${import.meta.env.BASE_URL}brand/studio81-logo-white.png`} alt="Studio81 Marketing" width={1400} height={667} loading="lazy" />
        </div>
      </div>

      <div className="container">
        <div className="footer__bottom label">
          <span>© {year} Studio81 Marketing</span>
          <span>
            Website by{' '}
            <Ext href={site.builtBy.href} className="footer__okd">
              {site.builtBy.label}
            </Ext>
          </span>
          <button type="button" className="footer__top-btn" onClick={() => scrollToTop(false)}>
            <Roll>Back to top ↑</Roll>
          </button>
        </div>
      </div>
    </footer>
  );
}
