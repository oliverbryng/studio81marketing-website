# V2 art direction — "Through the frame"

Written with the motion-brief-writer skill (two parts: summary + build prompt). Text marked FIXED must not change without the client.

## Part 1 — Summary

The logo's thin rectangle becomes a world: a corridor of glossy black 3D frames that the visitor flies through as they scroll, so "studio eighty one" stops being a flat badge and becomes the site's space. Every section after the hero borrows the same grammar — frames, depth, masks that open — with big kinetic Fraunces type, a pinned horizontal case gallery and a cursor that inverts everything it touches. Strictly black, white and grey; no invented facts, client gaps stay as placeholders.

## Part 2 — Build prompt

```
Viewport: responsive, designed at 1440x900 and 390x844. Single page.

1. Loader (first visit per session, max 1.5s; skipped for reduced motion)
   start 0.0s  ink screen, counter "00" bottom-right in Fraunces 18vw, logo centre
   change      counter 00→81 over 1.1s (power2.inOut) — 81 is the brand number, FIXED
   exit 1.15s  panel lifts (yPercent -100, 0.9s expo.inOut); hero intro starts underneath

2. Hero — Three.js
   Scene: 11 frames, same 2.1:1 proportion as the logo frame (logo bbox 1848x880),
   extruded rectangular rings, black glossy physical material (metalness 1, roughness .2,
   clearcoat 1) lit only by a neutral RoomEnvironment → reads as polished black chrome.
   Frames recede down the z axis 7 units apart with slight seeded rotations; 900 dust
   points drift. No colour anywhere.
   Idle: frames breathe (rotation ±0.04 rad, time-based), camera eases toward the pointer.
   Scroll: hero pins for 130% of the viewport. Camera dollies through the corridor
   (z 9 → -38, scrubbed), headline flies past (scale up + fade), then section 01 rises
   over the pinned hero.
   Headline (DRAFT, needs client approval): "Marketing that earns attention."
   Characters flip in from rotateX(-90deg) inside line masks, 18ms stagger, expo.out.

3. Marquee — "studio — eighty one —" in giant Fraunces, filled/outlined alternating.
   Base drift 40s/loop; scroll velocity adds speed and up to 8deg skew, eased back.

4. Studio — statement word-fill (scrubbed), designed placeholder art (big outlined
   numeral + frame) with 3D tilt toward the pointer.

5. Services — FIXED structure from the brief: number, name, intro, +/− accordion
   with included / problem / you receive / deliverables. Row hover: ink fill sweeps up
   and text inverts; a floating preview card follows the cursor on desktop.

6. Work — desktop: section pins, cards travel horizontally (ease none, containerAnimation),
   progress hairline at the bottom. Cards tilt in 3D toward the pointer. "View case"
   opens a side sheet (need / what we did / verified result). Mobile: vertical stack.
   Results are VERIFIED ONLY — placeholders until the client supplies them.

7. Contact — "Let's talk." scales up with scroll; 168px round magnetic CTA.
   Footer — the real logo, full width, revealed by a mask on scroll.

Global: custom cursor (dot + ring, mix-blend-mode: difference, labels "View"/"Open"),
animated film grain, Lenis smooth scroll. Transform/opacity only (accordion rows excepted).
Reduced motion: no loader, no pin, no dolly, static 3D frame render, plain fades.
After the build: capture hero at 0s/1.5s/3s, mid-dolly, each section at 1440 and 390;
check overlap, cut-off text, frame rate. No installs beyond three.js without asking.
```
