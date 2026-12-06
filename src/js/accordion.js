import { ScrollTrigger } from 'gsap/ScrollTrigger';

let refreshTimer;
const refreshSoon = () => {
  clearTimeout(refreshTimer);
  // Wait for the 700ms grid-rows transition before re-measuring triggers.
  refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 760);
};

function setOpen(trigger, open) {
  const panel = document.getElementById(trigger.getAttribute('aria-controls'));
  if (!panel) return;
  trigger.setAttribute('aria-expanded', String(open));
  panel.classList.toggle('is-open', open);
}

/**
 * Services accordion (single-open) and case-detail toggles.
 * Native <button>s give Enter/Space support; aria-expanded drives the +/− icon.
 */
export function initAccordions() {
  document.querySelectorAll('[data-accordion]').forEach((list) => {
    const single = list.dataset.accordion === 'single';
    const triggers = [...list.querySelectorAll('.acc__trigger')];

    triggers.forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const willOpen = trigger.getAttribute('aria-expanded') !== 'true';
        if (single && willOpen) triggers.forEach((t) => t !== trigger && setOpen(t, false));
        setOpen(trigger, willOpen);
        refreshSoon();
      });
    });
  });

  document.querySelectorAll('.case__toggle').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      setOpen(trigger, trigger.getAttribute('aria-expanded') !== 'true');
      refreshSoon();
    });
  });
}
