// Fonts are self-hosted (no third-party requests).
// Fraunces weight + optical-size axes (opsz keeps huge headlines refined; ~120 KB lighter than "full").
import '@fontsource-variable/fraunces/opsz.css';
import '@fontsource-variable/fraunces/opsz-italic.css';
import '@fontsource-variable/geist/wght.css';
import '@fontsource-variable/geist-mono/wght.css';
import './styles/main.css';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

import { initSmoothScroll, initAnchors } from './js/scroll.js';
import { initNav } from './js/nav.js';
import { initMenu } from './js/menu.js';
import { initAccordions } from './js/accordion.js';
import { initMotion } from './js/motion.js';

gsap.registerPlugin(ScrollTrigger, SplitText);
window.__s81Ready = true;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const lenis = initSmoothScroll(reduceMotion);
if (import.meta.env.DEV) Object.assign(window, { gsap, ScrollTrigger, lenis }); // dev-only inspection
initAnchors(lenis, reduceMotion);
initNav();
initMenu(lenis, reduceMotion);
initAccordions();
initMotion();

document.querySelectorAll('[data-year]').forEach((el) => {
  el.textContent = String(new Date().getFullYear());
});

// Fonts change line lengths: recalculate trigger positions once they're in.
document.fonts?.ready.then(() => ScrollTrigger.refresh());
