import { gsap } from 'gsap';

/** Full-screen mobile menu with focus trap, Escape to close and scroll lock. */
export function initMenu(lenis, reduceMotion) {
  const nav = document.querySelector('[data-nav]');
  const toggle = document.querySelector('[data-menu-toggle]');
  const menu = document.querySelector('[data-menu]');
  if (!nav || !toggle || !menu) return;

  const label = toggle.querySelector('.sr-only');
  const links = [...menu.querySelectorAll('a')];
  let previousTheme = 'dark';
  let isOpen = false;

  const focusables = () => [toggle, ...links];

  function open() {
    isOpen = true;
    previousTheme = nav.dataset.navTheme || 'dark';
    nav.dataset.navTheme = 'dark';
    nav.dataset.menuOpen = 'true';
    nav.classList.remove('is-hidden');
    menu.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    label.textContent = 'Close menu';
    document.body.style.overflow = 'hidden';
    lenis?.stop();

    if (!reduceMotion) {
      // Opacity only (not autoAlpha): the menu must stay focusable while it fades in.
      gsap.fromTo(menu, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power2.out', overwrite: true });
      gsap.fromTo(
        menu.querySelectorAll('.menu__list a'),
        { yPercent: 110 },
        { yPercent: 0, duration: 0.8, ease: 'expo.out', stagger: 0.05, delay: 0.05 },
      );
      gsap.fromTo(menu.querySelector('.menu__cta'), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'expo.out', delay: 0.25 });
    }
    links[0]?.focus();
  }

  function close({ restoreFocus = true } = {}) {
    if (!isOpen) return;
    isOpen = false;
    nav.dataset.menuOpen = 'false';
    nav.dataset.navTheme = previousTheme;
    toggle.setAttribute('aria-expanded', 'false');
    label.textContent = 'Open menu';
    document.body.style.overflow = '';
    lenis?.start();

    const finish = () => { menu.hidden = true; };
    if (reduceMotion) finish();
    else gsap.to(menu, { opacity: 0, duration: 0.25, ease: 'power2.in', overwrite: true, onComplete: finish });
    if (restoreFocus) toggle.focus();
  }

  toggle.addEventListener('click', () => (isOpen ? close() : open()));

  // Close before the anchor handler scrolls, so Lenis is running again.
  links.forEach((link) => link.addEventListener('click', () => close({ restoreFocus: false }), { capture: true }));

  document.addEventListener('keydown', (event) => {
    if (!isOpen) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === 'Tab') {
      const items = focusables();
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });

  window.matchMedia('(min-width: 901px)').addEventListener('change', (e) => e.matches && close({ restoreFocus: false }));
}
