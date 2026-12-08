import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { gsap, ScrollTrigger } from '../../lib/gsap';
import { motionOn } from '../../lib/env';
import { hideStage, showStage } from '../../lib/stage';
import { lockScroll, scrollToTop } from '../../lib/scroll';

type Ctx = { go: (to: string) => void };
const TransitionCtx = createContext<Ctx>({ go: () => {} });
export const usePageTransition = () => useContext(TransitionCtx);

const LABELS: Record<string, string> = {
  '/': 'Home',
  '/work': 'Work',
  '/services': 'Services',
  '/studio': 'Studio',
  '/contact': 'Contact',
};
const labelFor = (path: string) =>
  LABELS[path] ?? (path.startsWith('/work/') ? 'Case study' : 'Studio81');

/*
 * Page transition: an ink curtain rises over the page (expo.inOut), the route swaps underneath,
 * the scroll resets, then the curtain continues upward and the new page's entrances play.
 */
export function TransitionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const curtain = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const state = useRef({ busy: false, covering: false });

  const go = useCallback(
    (to: string) => {
      const url = new URL(to, window.location.origin);
      if (url.pathname === window.location.pathname) {
        scrollToTop(false);
        return;
      }
      if (state.current.busy) return;
      if (!motionOn() || !curtain.current) {
        navigate(to);
        return;
      }
      state.current.busy = true;
      lockScroll(true);
      if (label.current) label.current.textContent = labelFor(url.pathname);
      const c = curtain.current;
      const layers = c.querySelectorAll('.curtain__layer');
      gsap
        .timeline()
        .set(c, { visibility: 'visible' })
        .fromTo(layers, { yPercent: 100 }, { yPercent: 0, duration: 0.8, ease: 'expo.inOut', stagger: 0.07 })
        .fromTo(label.current, { yPercent: 110 }, { yPercent: 0, duration: 0.7, ease: 'expo.out' }, 0.45)
        .add(() => {
          hideStage();
          state.current.covering = true;
          navigate(to);
        }, '>-0.25');
    },
    [navigate],
  );

  // Runs after the new route's components mounted (parent layout effects run after children).
  useLayoutEffect(() => {
    scrollToTop(true);
    ScrollTrigger.refresh();
    if (!state.current.covering || !curtain.current) return;
    state.current.covering = false;
    const c = curtain.current;
    const layers = Array.from(c.querySelectorAll('.curtain__layer')).reverse();
    gsap
      .timeline({
        delay: 0.1,
        onComplete: () => {
          gsap.set(c, { visibility: 'hidden' });
          state.current.busy = false;
        },
      })
      .to(label.current, { yPercent: -110, duration: 0.5, ease: 'expo.in' }, 0)
      .to(layers, { yPercent: -100, duration: 0.9, ease: 'expo.inOut', stagger: 0.07 }, 0.15)
      .add(() => {
        lockScroll(false);
        showStage();
      }, 0.45);
  }, [location.key]);

  return (
    <TransitionCtx.Provider value={{ go }}>
      {children}
      <div className="curtain" ref={curtain} aria-hidden="true">
        <div className="curtain__layer curtain__layer--back" />
        <div className="curtain__layer curtain__layer--front">
          <div className="curtain__label">
            <span ref={label} className="curtain__text">Studio81</span>
          </div>
          <img className="curtain__logo" src={`${import.meta.env.BASE_URL}brand/studio81-logo-white-640.png`} alt="" width={640} height={305} />
        </div>
      </div>
    </TransitionCtx.Provider>
  );
}

type TLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { to: string };

/** Internal link that plays the curtain transition. Modifier-clicks open normally. */
export const TLink = forwardRef<HTMLAnchorElement, TLinkProps>(function TLink({ to, onClick, ...rest }, ref) {
  const { go } = usePageTransition();
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(to);
  };
  return <Link ref={ref} to={to} onClick={handle} {...rest} />;
});

export function useIsActive(to: string) {
  const { pathname } = useLocation();
  return to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`);
}
