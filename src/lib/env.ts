import { useEffect, useState } from 'react';

const mq = (q: string) => (typeof window !== 'undefined' ? window.matchMedia(q) : null);

/** True when the visitor asked for reduced motion. Read once per call. */
export const prefersReducedMotion = () =>
  !!mq('(prefers-reduced-motion: reduce)')?.matches || /[?&]reduced/.test(window.location.search);

/** Mouse/trackpad users only: cursor, magnetism and tilt are skipped on touch. */
export const hasFinePointer = () => !!mq('(hover: hover) and (pointer: fine)')?.matches;

/** Motion is on when the head script added `js-motion` (i.e. not reduced motion). */
export const motionOn = () => document.documentElement.classList.contains('js-motion');

export function useMediaQuery(query: string) {
  const [match, setMatch] = useState(() => !!mq(query)?.matches);
  useEffect(() => {
    const m = mq(query);
    if (!m) return;
    const on = () => setMatch(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [query]);
  return match;
}

export const useReducedMotion = () => useMediaQuery('(prefers-reduced-motion: reduce)');

export function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/** Placeholder marking is visible in dev, or with ?review in the URL. */
export const reviewMode = () =>
  import.meta.env.DEV || new URLSearchParams(window.location.search).has('review');
