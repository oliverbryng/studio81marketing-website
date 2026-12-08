# PROJECT_PROGRESS — Studio81 Marketing website

Resume point for any interrupted session. Update this file at every milestone.

## Stack (v3)
React 19 + TypeScript + Vite 8 · React Three Fiber 9 + three 0.187 (glass transmission + custom shaders; no drei) · GSAP 3.15 (ScrollTrigger, SplitText, @gsap/react useGSAP) · Lenis smooth scroll · React Router 7 · plain modern CSS (tokens + per-area files). Fonts self-hosted via @fontsource-variable (Fraunces, Geist, Geist Mono).

Preview: `npm run dev` → http://localhost:5181 · Build: `npm run build` · Serve build: `npm run preview` → http://localhost:5182

## Status
- [x] Git repository; v2 vanilla archived in `_archive/v2-vanilla/`
- [x] React/TS toolchain (vite.config.ts, tsconfig.json, index.html entry)
- [x] Core: router, Lenis, curtain page transitions, layout, nav (theme-aware, hides on scroll), mobile menu (focus trap, Esc, inert page), footer (logo reveal), first-visit loader (00→81), grain
- [x] v4 redesign ("less AI slop"): removed frame corridor/tunnels, custom cursor ring, round CTA disc, circled +/− toggles, scroll-cue line, outlined numerals/marquee words, eyebrow rules
- [x] 3D hero v4: GPU particle system (`src/components/three/particles/`) — dust → real logo → scroll morph to giant "81", pointer repel, one draw call, DPR ≤ 1.5 with adaptive drop, renders only on screen, still-logo fallback without WebGL, static formed frame for reduced motion
- [x] Particle words (`Mark3D`) on Studio ("81"), Contact ("hello.") and 404 ("404"); 404 copy now "Nothing here."
- [x] Placeholder art redrawn as an empty lit photo studio (no lines, no numerals)
- [x] v5 ("wow"): marquee ticker removed everywhere; particles replaced by a glass "81" (`src/components/three/glass/`): Fraunces outline traced from canvas → extruded + bevelled geometry, MeshPhysicalMaterial transmission, baked softbox environment, light-bar backdrop the glass refracts, dust, pointer lean, scroll swing + light sweep. Same glass for inner-page words (`Mark3D`). Adaptive DPR + transmission resolution; renders only on screen
- [x] v6: home "Four steps" grid replaced by a pinned 3D story (`ProductStory` + `src/components/three/story/`): a product on a plinth gets a label and pack (design), a poster and billboard rise (advertising), a product page and social post fly in (websites), then lit ads rise everywhere and the product grows (growth). All mockup art is drawn in code for a placeholder "Your brand". Chapter buttons jump to each chapter; reduced motion shows one still + the chapters as a list
- [x] "How we work" on Services/Studio redesigned: sticky giant verbs that light up as you read
- [x] Service areas named from Studio81's own description: Design, Advertising, Websites, Marketing & growth (copy still draft, `placeholder: true`); story copy in `site.ts` → `story` (draft)
- [x] Home: hero, marquee (velocity skew), statement word-fill, services accordion (+/−, hover fill, floating preview), pinned horizontal work rail, approach, contact CTA
- [x] Pages: Services (sticky index + detail blocks), Work (filters + asymmetric grid), Case study template `/work/:slug` (+ next case), Studio, Contact (validated form → mailto), 404
- [x] QA pass 1: all routes render; transitions; menu; accordion; form validation; no horizontal overflow at 375px on any page; reduced motion (`?reduced`); production build; three.js lazy-loaded
- [x] QA pass 2: tablet 768 + 1024 layouts, keyboard (skip link, visible focus, menu trap), hover states (row fill, preview card)
- [x] Polish + report (v3 delivered for review; next: real client content)
- [x] **v7 (current `/`): one-page landing built on the client's reference template** (video `Download (1).mp4`, a template site; layout only, none of its text, logos or images). Files: `src/pages/Landing.tsx`, `src/components/landing/`, `src/styles/landing.css`. Sections: photo hero with glass nav pill → industries strip → bento (sunlight card, rotating chat card, "tailored" accordion chips) → 6 solutions → what sets us apart → values (Clarity/Creativity/Consistency/ROI, no numbers) → dark offers band (free consultation + The Profitable Ads Formula 250€) → FAQ with the glass 81 → CTA → dark rounded footer card
- [x] v7 hero background is rendered, not a photo: `HeroBackdrop.tsx` — sunlit concrete colonnade, sky dome, soft shadows, 16k instanced grass blades in the wind, slow camera drift + pointer lean. CSS fallback without WebGL; still frame for reduced motion. Can be swapped for a real photo any time
- [x] Real content from studio81marketing.com in `site.ts`: description, email ida@studio81marketing.com, WhatsApp +971 50 893 0216, six services with their own intros, five industries, Ads Formula (price + includes; next date still a placeholder)
- [x] Old pages stay reachable but unlinked: `/v6` (previous home), /services, /work, /studio, /contact. The first-visit loader is no longer used
- [x] Deep links work: `/#solutions`, `/#industries`, `/#ads-formula`, `/#faq`, `/#contact`
- [x] **v8**: hero rebuilt for realism (`HeroBackdrop.tsx` + shared `nature.ts`): colonnade with rounded pillars, bases, capitals, beams and roof; polished terrace that catches the sky; reflecting pool (planar `Reflector` + ripple/fresnel/sun-glint shader); ~64k wind-blown grass blades + wildflowers (world-space gusts, translucent tips), back meadow and hazy hills; soft VSM sun shadows baked once; sky IBL; own post pass (depth-of-field from the depth buffer, bloom, warm grade, vignette, grain). Two quality tiers + automatic step-down if frames are slow
- [x] v8: the hero scene takes three "photos" of itself after load (`shots.ts`: pool, grass, ceiling) used in the bento card, the approach photo card and the footer thumbnail
- [x] v8: FAQ object is now `Monolith.tsx` — a floating concrete block with a meadow tuft and a polished bronze "81", soft shadow, pointer lean (replaces the dark glass 81)
- [x] v8: all prices removed (user request). Ads Formula section now has everything from the old site: who it's for, what you'll learn, what's included, before you join, disclaimer. Newsletter signup (opens an e-mail, no backend), section tags, E-mail button in the CTA
- [x] **v9**: hero is now a product story (`HeroBackdrop.tsx`, `product.ts`, `screens.ts`). Colonnade and roof removed; the golden meadow, reflecting pool, hazy hills, light and post pass stay. In the middle, behind the headline: a frosted glass flacon (real transmission under a glossy clear coat) with a faceted gold cap on a low polished concrete plinth, placeholder label "Your brand". The hero pins and the scroll drives four steps (GSAP scrub → `signal.p`): Design (camera in, the label is traced then filled), Advertising (thin glass screens with code-drawn ads rise from the grass), Web & social (a web page and a phone with a post rise), Growth (camera pulls back, a field of screens lights up, the sun sets in gold, the bottle glows). Each step has a short caption. Reflection uses layers (0 + stand-in bottle on 3) and is rendered once per frame outside the transmission pass; shadows re-render only when the story moves
- [x] v9: card pictures come from the same scene at other angles and story moments (`shots.ts`: reflection, screens, meadow, golden, wide; framed the same on any screen shape, the wide one taken upright on phones). The FAQ's separate 3D block (Monolith) is replaced by the golden-hour picture
- [x] v9 page after the hero, rebuilt to be skimmable: industries → What we do (one-line services + sticky scene picture) → full-width golden-hour showcase ("We understand the link between marketing and sales" + the four values) → How it starts (3 steps + buttons) → offers → FAQ (short line + list per answer) → CTA → footer with e-mail and phone. Bento, chat card, Apart and Values sections removed (content merged)
- [x] v9 clean-up ("less AI slop"): sparkle icons, floating glass chips, the chat-bubble card, glass pills, em dashes and the italic accent word in every heading removed. Section labels are small caps after a hairline; solutions are an editorial list; the bento has a quiet "How it starts" card
- [x] v9: logo sharper and larger (new full-resolution crops of `5.png`: `studio81-logo-white-960.png`, `-1868.png`; original untouched)
- [x] Mobile: fewer blades, screens pulled in toward the product, camera further back in portrait. Slow devices drop bloom and resolution automatically. Reduced motion: still of the last step, the four steps as a quiet list
- `/?story=0.4` freezes the scene at a point in the story for screenshots

## Known issues
- Console shows `THREE.Clock: This module has been deprecated` — a warning from inside React Three Fiber 9.8, not our code. No errors.
- Dev server is slow on first load of a route (module compile); the production build is fast.
- 3D chunk (three + R3F) is ~248 KB gzip, lazy-loaded only on pages with 3D; initial JS ~152 KB gzip.
- FPS measured only in the hidden in-app browser pane (capped ~30 fps for every page); the glass hero holds that cap with no drops. Re-check on a real 60/120 Hz screen and a mid-range phone.

## Rules that never change
- Monochrome only. Real logo only (`public/brand/`, original `5.png` untouched).
- Never invent clients, results, statistics or testimonials. All client facts live in `src/content/site.ts` and are flagged `placeholder: true` (shown with a dashed underline in dev or with `?review`).
- Do not deploy or publish without the user's permission.

## Content still needed from Studio81
v7/v8: next Ads Formula date, newsletter tool (currently mailto), approval of the bento/chat/offer copy written from their site, social links, real photos (hero can take one), testimonials only if real.
Older list: Real headline/positioning approval, service list (names, categories, intro, problem, included, receive, deliverables), cases (client, images, need, what was done, verified results with source + period), team (names, roles, portraits), email, phone, location, hours, social links, studio photography, SVG or dark logo.

## QA switches
- `?review` — show placeholder markings in production.
- `?reduced` — simulate prefers-reduced-motion.

## v10: calmer page after the hero (2026-12-06)
- Feedback: the 3D start is good, everything after it was too full and looked AI-made.
- Page after the hero is now five blocks on warm paper (#f6f2eb), ink and one gold, on one editorial grid
  (small label on a ruled line in a left column, content on the right):
  Services (six names + one line each, industries as one line) → Approach (full-bleed scene picture,
  one sentence, four values as words) → Seminar (Ads Formula: title, picture, what you learn, what is
  included, one button) → FAQ (5 questions) → dark Contact/footer (route in 3 steps, e-mail and
  WhatsApp as big rows, logo, newsletter, links).
- Removed: industries strip, "How it starts" section, the offers band with two cards and three boxes,
  separate CTA, footer mini card / social icons / pages dropdown, hairline tags before every title.

## v11: a different picture for every place (2026-12-06)
- Feedback: the pictures after the hero all looked the same (the bottle every time).
- The scene now takes 8 pictures, each with its own subject (see SHOTS in HeroBackdrop.tsx):
  web (browser page), brand (label macro), mail (phone showing a newsletter: the phone's screen is
  swapped to newsletterTexture() for that one frame), social (phone at sunset), content (bottle
  reflected in the pool), ads (billboard at sunset), poster ("Made to be noticed", used by the
  seminar), horizon (pool and glowing screens at sunset, no bottle, used by Approach).
- Services: a sticky 4:5 picture beside the list switches to the matching service, both on hover
  and as each row passes the middle of the screen, with a caption "name  n / 6". On phones each row
  gets a small thumbnail instead.

## v12: text only after the hero (2026-12-06)
- Feedback: skip the pictures after the hero; clear, structured text you understand at once.
- No pictures below the hero any more. The scene no longer takes any (shots.ts, takeShot and the
  newsletter texture are removed).
- Services: six in a 3 x 2 grid (number, name, one line), industries on one ruled line.
- Approach: one statement that fills in word by word as you read, then the four values with a line each.
- Seminar: facts row (format, length, replay, next session), three short lists (learn, included,
  for), one button with the disclaimer beside it.
- "Site by OKD Web" now links to https://okdweb.com (new tab).

## v13: the scroll story, back and better (2026-12-07)
- Feedback: "the scroll animation on the 3D is gone". It still ran normally, but with reduced motion
  on (common on phones) the hero only showed a still of the last step.
- Reduced motion now keeps the story: the hero pins and the scroll walks through the four steps, each a
  still that swaps in with a 0.22 s fade (no camera flight). `signal.redraw()` asks the on-demand
  frame loop for new frames.
- For everyone: a step rail (right side on desktop, four bars under the nav on phones) shows where you
  are and jumps to a step on click; each caption has a short line under it; caption lines stagger in;
  scrub smoothing 0.6.

## v14: full redesign after rno1.com (2026-12-08)
- Brief: recreate the design language of https://www.rno1.com/ for Studio81 (no copied branding,
  copy or assets). Kept React, the content and the 3D hero.
- Look: black and near-black (#1c1b1e) sections, giant grey uppercase condensed titles
  (Big Shoulders Display, the one new dependency), Geist body, Geist Mono labels, one champagne
  accent #d9c4a1. 8 px buttons whose label rolls up on hover.
- Order: Hero (3D story, small H1 bottom left, "What we do" bottom right) / What we make (2 x 2
  large CSS-drawn format visuals: poster, website, online shop, identity, all branded "your
  brand", no clients) / Services (10 services, the one at mid-screen lights up, sticky panel
  with number and text) / Approach (giant title, statement that fills in, values, 3 steps) /
  Ads Formula (light card that scales up as it enters) / FAQ (sticky title + accordion) /
  footer (giant LET'S / TALK sliding in, contact, links, newsletter, Site by OKD Web).
- Nav: logo left, links right, champagne "Let's talk" pill; hides on scroll down, returns on
  scroll up; full-screen menu with big condensed links on phones.
- New: src/components/landing/ShowcaseArt.tsx, src/styles/showcase.css, data-split="rise".
- Fix: reloading the page could crash inside ScrollTrigger.refresh() (split-text triggers made
  while pinned/timeline triggers were still unmeasured). useReveals now waits for fonts and a
  frame; data-fill no longer auto-splits; deep links (/#faq) hold the hash in main.tsx until the
  page is built.
- SEO: title and description now say "Building brands that convert" and list the services.

## v15: six services and a hero without 3D (2026-12-08)
- What we do now shows Studio81's six services in short, plain lines: Web Design & SEO,
  Branding & Graphic Design, Newsletters & Lead Generation, Social Media Management, Content
  Creation, Advertising. New CSS visuals for mail, social and content (ShowcaseArt.tsx).
- Hero: the WebGL scene is gone. New `HeroStage.tsx` + `hero-stage.css`: a giant STUDIO81
  wordmark ("81" in champagne) with the six service cards on a carousel in CSS 3D perspective
  (reflections, a light sweep, pointer tilt, slow bob). Intro: letters rise, cards deal in while
  the ring spins up. The pinned scroll turns the ring to each step's card (Branding,
  Advertising, Web & SEO + Social) and fans all six out for Growth. One gsap.ticker writes the
  transforms; paused off-screen; reduced motion swaps still steps.
- Removed: HeroBackdrop.tsx, product.ts, nature.ts, screens.ts (a night-studio 3D version was
  tried first and dropped). three/R3F stay for the other pages.

## v16: video slot and a black/grey palette (2026-12-08)
- Hero is now one full-screen video. Studio81 sends the film later: put it in public/video/ and
  set HERO_VIDEO in Landing.tsx. Until then a marked placeholder shows ("Video coming soon").
  The video plays muted in a loop only while on screen; no autoplay with reduced motion.
  Scrolling away scales the film back and fades it into black. The pinned story and rail are gone.
- Removed the champagne accent everywhere (accent is now #e8e8e8; the service visuals were
  converted to greyscale). Sections fade black → grey → black instead of hard edges.
- Removed: HeroStage.tsx, hero-stage.css.

## v17: shorter services, room for client logos (2026-12-08)
- Services: the long list with a sticky panel is now a 5 x 2 grid of short cards (name + one
  line). Industries as small pills.
- Approach: one short line, four values in a row, three steps in a row.
- Section titles are smaller (clamp max 9.5rem instead of 15rem).
- New "Brands we have helped" row under Approach: six marked placeholders until Studio81 sends
  real client logos (fill BRANDS in Landing.tsx). No invented names.

## v18: back to rno1.com in everything (2026-12-08)
- Colours like rno1.com: graphite #1d1c1f (hero, Clients, footer) and black (What we do,
  Services, FAQ), heavy grey titles #54585d (weight 800), purple #9747ff on Let's talk, light
  card #d4d5da. No fades between sections.
- What we do: six image placeholders (fill `img` in WORK). Clients (like RNO1 Partnerships):
  full-width title, one line about the industries, four grey logo tiles (placeholders; fill
  BRANDS). Services: ten names in two columns + Start a project. FAQ: plus on the left, no lines.
  Approach removed; its values and steps are now FAQ answers.
- Removed: ShowcaseArt.tsx, showcase.css.

## v19: beige accent, shorter seminar card (2026-12-08)
- Accent is beige #d9c4a1 again instead of RNO1's purple (Let's talk with dark text).
- The Ads Formula card keeps its design with shorter text (SEMINAR in Landing.tsx); the full
  details stay in site.ts and the FAQ.

## v20: everything fits at every size (2026-12-08)
- With a classic scrollbar, vw-sized titles were wider than their box and SplitText broke words
  ("CLIEN / TS"). Sections (and the seminar card) are now size containers and every big title
  uses cqw, so it is sized to its own box. Logo tiles stay 4 across down to 640 px.
- Checked at 18 widths from 320 to 1920 px with a 17 px scrollbar: no broken words, no overflow.

## v21: FAQ removed (2026-12-08)
- The FAQ section, its nav/footer link and its CSS are gone.

## v22: white accent (2026-12-08)
- Beige removed; the accent is white (Let's talk white with dark text, light grey on hover).

## v23
- Fix: mobilmenyn visade sidan bakom efter scroll; nu helsvart överlägg.

## v24
- Mobilmenyns bakgrund kommer direkt tillsammans med texten.

## v25
- Work-kort har Unsplash-bilder (tillfälliga).

## v26
- "Book a free consultation" borttagen (hero + kontakt).

## v27
- Ads Formula-video (1080p, Wix) i seminariekortet.

## v28
- Clients-sektion borttagen (loggor kommer senare längst ner).
- Ads Formula-video autospelar ljudlöst i vy, pausar utanför.

## v29
- Video: ljud vid autoplay (efter första interaktion), 4K på högupplösta skärmar.
- Secure my spot -> studio81marketing.com/adsformula.

## v30
- GitHub Pages: workflow pages.yml (base /studio81marketing-website/), BASE_URL för loggor, router basename. Pages-källa måste vara "GitHub Actions".
