import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motionOn } from '../../lib/env';
import { ScrollTrigger } from '../../lib/gsap';
import { startSmoothScroll, stopSmoothScroll } from '../../lib/scroll';
import { TransitionProvider } from './Transition';
import { Nav } from './Nav';
import { Menu } from './Menu';
import { Footer } from './Footer';
import { Cursor, Grain, Loader } from './Overlays';

export function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const location = useLocation();

  useEffect(() => {
    if (motionOn()) startSmoothScroll();
    return () => stopSmoothScroll();
  }, []);

  // Keep every ScrollTrigger (pins especially) correct when content height changes:
  // fonts settling, accordions opening, images loading.
  useEffect(() => {
    const main = document.getElementById('main');
    if (!main) return;
    let last = main.offsetHeight;
    let t = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(t);
      t = window.setTimeout(() => {
        const h = main.offsetHeight;
        if (Math.abs(h - last) < 2) return;
        last = h;
        ScrollTrigger.refresh();
      }, 220);
    });
    ro.observe(main);
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    return () => {
      ro.disconnect();
      window.clearTimeout(t);
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const toggle = useCallback(() => setMenuOpen((o) => !o), []);
  const close = useCallback(() => setMenuOpen(false), []);

  return (
    <TransitionProvider>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Nav menuOpen={menuOpen} onToggleMenu={toggle} toggleRef={toggleRef} />
      <Menu open={menuOpen} onClose={close} toggleRef={toggleRef} />
      <main id="main" tabIndex={-1} inert={menuOpen}>
        <Fragment key={location.pathname}>
          <Outlet />
        </Fragment>
      </main>
      <Footer inert={menuOpen} />
      <Loader />
      <Cursor />
      <Grain />
    </TransitionProvider>
  );
}
