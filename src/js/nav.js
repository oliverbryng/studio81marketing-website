import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * Navigation behaviour:
 * - translucent material once the page has scrolled (apple-design §12)
 * - hides on scroll down, returns on scroll up
 * - takes the colour theme of the section beneath it
 * - marks the link of the section in view
 */
export function initNav() {
  const nav = document.querySelector('[data-nav]');
  if (!nav) return;

  const setTheme = (theme) => {
    if (nav.dataset.menuOpen === 'true') return;
    nav.dataset.navTheme = theme;
  };
  setTheme('dark');

  const sync = (y, goingDown = false) => {
    nav.classList.toggle('is-scrolled', y > 24);
    const menuOpen = nav.dataset.menuOpen === 'true';
    const focusInside = nav.contains(document.activeElement);
    nav.classList.toggle('is-hidden', goingDown && y > window.innerHeight * 0.6 && !menuOpen && !focusInside);
  };

  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => sync(self.scroll(), self.direction === 1),
  });
  // Also correct after reloads that restore a mid-page scroll position.
  ScrollTrigger.addEventListener('refresh', () => sync(window.scrollY));
  sync(window.scrollY);

  // Theme switching — the nav sits at the top, so check what's under its middle.
  document.querySelectorAll('[data-theme]').forEach((section) => {
    ScrollTrigger.create({
      trigger: section,
      start: () => `top ${nav.offsetHeight / 2}px`,
      end: () => `bottom ${nav.offsetHeight / 2}px`,
      onToggle: (self) => self.isActive && setTheme(section.dataset.theme),
    });
  });

  // Active section indicator
  const links = [...document.querySelectorAll('[data-nav-link]')];
  links.forEach((link) => {
    const section = document.querySelector(link.getAttribute('href'));
    if (!section) return;
    ScrollTrigger.create({
      trigger: section,
      start: 'top 55%',
      end: 'bottom 55%',
      onToggle(self) {
        link.classList.toggle('is-active', self.isActive);
        if (self.isActive) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      },
    });
  });

  // Keyboard users: never leave a focused element in a hidden nav.
  nav.addEventListener('focusin', () => nav.classList.remove('is-hidden'));
}
