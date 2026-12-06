# PROJECT_PROGRESS — Studio81 Marketing website

Resume point for any interrupted session. Update this file at every milestone.

## Stack (v3)
React 19 + TypeScript + Vite 8 · React Three Fiber 9 + drei 10 (3D) · GSAP 3.15 (ScrollTrigger, SplitText, @gsap/react useGSAP) · Lenis smooth scroll · React Router 7 · plain modern CSS (tokens + per-area files). Fonts self-hosted via @fontsource-variable (Fraunces, Geist, Geist Mono).

Preview: `npm run dev` → http://localhost:5181 · Build: `npm run build` · Serve build: `npm run preview` → http://localhost:5182

## Status
- [x] Git repository; v2 vanilla archived in `_archive/v2-vanilla/`
- [x] React/TS toolchain (vite.config.ts, tsconfig.json, index.html entry)
- [x] Core: router, Lenis, curtain page transitions, layout, nav (theme-aware, hides on scroll), mobile menu (focus trap, Esc, inert page), footer (logo reveal), cursor, first-visit loader (00→81), grain
- [x] 3D hero: R3F frame corridor, pinned scroll dolly that lands on the real logo, pointer parallax, pauses off-screen, CSS fallback without WebGL, static render for reduced motion
- [x] 3D still life (`Frame3D`) on Studio, Contact and 404
- [x] Home: hero, marquee (velocity skew), statement word-fill, services accordion (+/−, hover fill, floating preview), pinned horizontal work rail, approach, contact CTA
- [x] Pages: Services (sticky index + detail blocks), Work (filters + asymmetric grid), Case study template `/work/:slug` (+ next case), Studio, Contact (validated form → mailto), 404
- [x] QA pass 1: all routes render; transitions; menu; accordion; form validation; no horizontal overflow at 375px on any page; reduced motion (`?reduced`); production build; three.js lazy-loaded
- [x] QA pass 2: tablet 768 + 1024 layouts, keyboard (skip link, visible focus, menu trap), hover states (row fill, cursor label, preview card)
- [x] Polish + report (v3 delivered for review; next: real client content)

## Known issues
- Console shows `THREE.Clock: This module has been deprecated` — a warning from inside React Three Fiber 9.8, not our code. No errors.
- Dev server is slow on first load of a route (module compile); the production build is fast.

## Rules that never change
- Monochrome only. Real logo only (`public/brand/`, original `5.png` untouched).
- Never invent clients, results, statistics or testimonials. All client facts live in `src/content/site.ts` and are flagged `placeholder: true` (shown with a dashed underline in dev or with `?review`).
- Do not deploy or publish without the user's permission.

## Content still needed from Studio81
Real headline/positioning approval, service list (names, categories, intro, problem, included, receive, deliverables), cases (client, images, need, what was done, verified results with source + period), team (names, roles, portraits), email, phone, location, hours, social links, studio photography, SVG or dark logo.

## QA switches
- `?review` — show placeholder markings in production.
- `?reduced` — simulate prefers-reduced-motion.
