import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

// MOTION.md §4: entrances expo.out, critically damped (no bounce).
gsap.defaults({ ease: 'expo.out', duration: 0.7 });
ScrollTrigger.config({ ignoreMobileResize: true });
if (import.meta.env.DEV) Object.assign(window, { __gsap: gsap, __ST: ScrollTrigger });

export const DUR = { instant: 0.12, quick: 0.24, base: 0.7, slow: 1 } as const;
export const STAGGER = { char: 0.018, line: 0.06, card: 0.09 } as const;

export { gsap, ScrollTrigger, SplitText, useGSAP };
