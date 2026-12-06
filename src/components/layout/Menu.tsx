import { useEffect, useRef } from 'react';
import { nav, site } from '../../content/site';
import { gsap, useGSAP } from '../../lib/gsap';
import { motionOn } from '../../lib/env';
import { lockScroll } from '../../lib/scroll';
import { TLink, useIsActive } from './Transition';
import { Socials } from '../ui/Primitives';

type Props = { open: boolean; onClose: () => void; toggleRef: React.RefObject<HTMLButtonElement | null> };

function MenuItem({ to, label, index, onClose }: { to: string; label: string; index: string; onClose: () => void }) {
  const active = useIsActive(to);
  return (
    <li className="menu__item">
      <TLink
        to={to}
        className={`menu__link${active ? ' is-active' : ''}`}
        aria-current={active ? 'page' : undefined}
        onClick={onClose}
      >
        <span className="menu__idx label" aria-hidden="true">{index}</span>
        <span className="menu__word">{label}</span>
      </TLink>
    </li>
  );
}

/** Full-screen menu (mobile + tablet). Focus is trapped while open; Esc closes it. */
export function Menu({ open, onClose, toggleRef }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const fast = !motionOn();
      tl.current = gsap
        .timeline({ paused: true, defaults: { ease: 'expo.inOut' } })
        .set(el, { visibility: 'visible' })
        .fromTo(el, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: fast ? 0.2 : 0.9 })
        .from(
          '.menu__word, .menu__idx',
          { yPercent: 110, duration: fast ? 0.01 : 1, ease: 'expo.out', stagger: 0.05 },
          fast ? 0 : 0.35,
        )
        .from('.menu__foot > *', { opacity: 0, y: 16, duration: 0.6, ease: 'expo.out', stagger: 0.05 }, fast ? 0 : 0.6);
    },
    { scope: root },
  );

  useEffect(() => {
    const t = tl.current;
    if (!t) return;
    if (open) {
      lockScroll(true);
      t.timeScale(1).play();
      const first = root.current?.querySelector<HTMLElement>('.menu__link');
      window.setTimeout(() => first?.focus({ preventScroll: true }), 50);
    } else if (t.progress() > 0) {
      lockScroll(false);
      t.timeScale(1.6).reverse();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        toggleRef.current?.focus();
        return;
      }
      if (e.key !== 'Tab' || !root.current) return;
      const items = [
        toggleRef.current,
        ...Array.from(root.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')),
      ].filter(Boolean) as HTMLElement[];
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose, toggleRef]);

  return (
    <div
      ref={root}
      id="site-menu"
      className="menu theme-dark"
      role="dialog"
      aria-modal="true"
      aria-label="Site menu"
      aria-hidden={!open}
      inert={!open}
    >
      <div className="menu__inner container">
        <nav aria-label="Menu">
          <ul className="menu__list">
            <MenuItem to="/" label="Home" index="00" onClose={onClose} />
            {nav.map((n) => (
              <MenuItem key={n.to} {...n} onClose={onClose} />
            ))}
          </ul>
        </nav>
        <div className="menu__foot">
          <a className="link-line" href={site.email.href} data-placeholder>
            {site.email.label}
          </a>
          <Socials className="menu__social label" />
        </div>
      </div>
    </div>
  );
}
