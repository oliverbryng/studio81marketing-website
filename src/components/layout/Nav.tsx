import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { nav } from '../../content/site';
import { TLink, useIsActive } from './Transition';
import { Roll } from '../ui/Roll';

function NavItem({ to, label, index }: { to: string; label: string; index: string }) {
  const active = useIsActive(to);
  return (
    <li>
      <TLink to={to} className={`nav__link${active ? ' is-active' : ''}`} aria-current={active ? 'page' : undefined}>
        <span className="nav__idx label" aria-hidden="true">{index}</span>
        <Roll>{label}</Roll>
      </TLink>
    </li>
  );
}

type Props = { menuOpen: boolean; onToggleMenu: () => void; toggleRef: React.RefObject<HTMLButtonElement | null> };

/*
 * Translucent nav. Its theme follows whatever section sits underneath (data-theme),
 * it slides away while scrolling down and returns on the way up.
 */
export function Nav({ menuOpen, onToggleMenu, toggleRef }: Props) {
  const header = useRef<HTMLElement>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    let last = window.scrollY;
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      const h = header.current?.offsetHeight ?? 76;
      const stack = document.elementsFromPoint(window.innerWidth / 2, h / 2);
      const under = stack.find((el) => !header.current?.contains(el) && el.closest('[data-theme]'));
      const t = under?.closest('[data-theme]')?.getAttribute('data-theme');
      setTheme(t === 'light' ? 'light' : 'dark');
      setScrolled(y > 24);
      if (Math.abs(y - last) > 6) {
        setHidden(y > last && y > 240);
        last = y;
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    const t = window.setTimeout(update, 120);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.clearTimeout(t);
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [pathname]);

  const shownTheme = menuOpen ? 'dark' : theme;
  const cls = [
    'nav',
    `nav--${shownTheme}`,
    hidden && !menuOpen ? 'is-hidden' : '',
    scrolled && !menuOpen ? 'is-scrolled' : '',
    menuOpen ? 'is-open' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <header ref={header} className={cls}>
      <div className="nav__inner container">
        <TLink to="/" className="nav__logo" aria-label="Studio81 Marketing — home">
          <img src={`${import.meta.env.BASE_URL}brand/studio81-logo-white-640.png`} alt="" width={640} height={305} />
        </TLink>

        <nav className="nav__links" aria-label="Main">
          <ul>
            {nav.map((item) => (
              <NavItem key={item.to} {...item} />
            ))}
          </ul>
        </nav>

        <div className="nav__end">
          <TLink to="/contact" className="pill pill--solid nav__cta">
            <Roll>Start a project</Roll>
          </TLink>
          <button
            ref={toggleRef}
            type="button"
            className="nav__toggle"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            onClick={onToggleMenu}
          >
            <span className="sr-only">{menuOpen ? 'Close menu' : 'Open menu'}</span>
            <span className="nav__toggle-label label" aria-hidden="true">
              {menuOpen ? 'Close' : 'Menu'}
            </span>
            <span className="nav__burger" aria-hidden="true">
              <span />
              <span />
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
