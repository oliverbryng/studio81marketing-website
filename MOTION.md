# MOTION.md — Studio81 Marketing (v2)

Read in full before designing or animating anything for this site. The file sets the look, not the ambition. When the brief says go all out, go all out.

No reference frames were supplied. These rules come from the logo, the brief, the client's two references and OKD Web's v2 direction (`briefs/v2-art-direction.md`). Anything undecided is marked ASK ME.

## 1. Colour (hex, and what each is for)
| Token | Hex | Use |
|---|---|---|
| ink | `#0A0A0A` | Dark ground, primary text on light |
| graphite | `#141413` / `#1C1C1B` / `#2A2A28` | Raised surfaces on dark, hairlines on dark |
| stone | `#8C8B87` | Secondary text on dark (>= 4.5:1 on ink) |
| stone-dark | `#5E5D5A` | Secondary text on light (>= 4.5:1 on bone) |
| mist | `#D9D8D4` | Hairlines on light |
| bone | `#F4F3F0` | Light ground (off-white) |
| paper | `#FFFFFF` | Text on dark, cards on bone |

No other hues, in CSS or in 3D. The 3D scene is lit by a neutral environment only, so reflections stay grey.

## 2. Type
- Display: **Fraunces** variable (weight + optical-size axes). Tracking `-0.04em` at hero size, `-0.03em` at h2. One italic accent per heading, echoing "eighty one".
- Body: **Geist** variable 400/500, 17–18px, line-height 1.6.
- Labels: **Geist Mono**, 11–12px, uppercase, `+0.12em`.
- Scale: hero 72→220px, marquee 120→320px, h2 48→128px.

## 3. Timing
| Token | Value | Use |
|---|---|---|
| instant | 120ms | Press feedback |
| quick | 240ms | Icon morphs, colour |
| base | 700ms | Entrances |
| slow | 1000ms | Headline reveals |
| stagger | 18ms per char, 60ms per line, 90ms per card |
| loader | 1.5s maximum, first visit per session only |

Entrances play once. Scrubbed motion (dolly, marquee velocity, word-fill, horizontal gallery, parallax) follows the scroll exactly.

## 4. How things move
- Easing: entrances `expo.out`; panels and loader `expo.inOut`; scrubbed tweens `none`; UI CSS `cubic-bezier(0.2, 0, 0, 1)`. Critically damped: no bounce (apple-design).
- 3D: one GPU particle system (single draw call, all motion in the vertex shader). Dust gathers into the real logo (3s, `power3.inOut`), the pointer pushes points aside, and on scroll the same points re-form as a giant italic "81". Inner pages use particle words ("81", "hello.", "404"). Cards tilt at most 6deg toward the pointer and spring back over 600ms.
- Pinning is allowed in exactly two places: the hero (150%, logo → "81" morph) and the work gallery (horizontal). Nowhere else.
- Hover: rows fill with ink from the bottom (500ms) and invert; buttons are magnetic (max 12px pull, `power3.out` 0.6s back).
- Cursor: the system cursor. No custom cursor ring.
- Reduced motion: no loader, pins, morph, splits or magnetism. The particle logo is drawn once, already formed, and 200ms fades only.

## 5. Texture and finish
- Animated film grain over the whole page at 5% opacity (8 steps/s).
- The motif is points of light: the logo and the number 81 made of dust. Placeholder art is an empty, softly lit photo studio (cyc wall, horizon, pool of light).
- No decorative line work: no nested-frame tunnels, outlined/stroked numerals, circled icons, round CTA discs, scroll-cue lines or eyebrow rules. Square corners except pills.

## 6. Never
1. Never bounce or overshoot.
2. Never pin anything except the hero and the work gallery.
3. Never animate layout properties, with one exception: accordion panels use `grid-template-rows 0fr → 1fr` (700ms) because content height is unknown.
4. Never block reading: the loader is 1.5s or less, once per session, and the hero headline is readable by 2.2s.
5. Never add colour, even in 3D lighting.
6. Never reintroduce "AI template" tells: wireframe tunnels, rings around the cursor, circular CTA badges, outlined display text.

## 7. One example done right (hero, first visit)
0.0s ink and grain; the counter starts at 00. 1.1s it reads 81. 1.15s the loader lifts.
1.3s headline characters rise line by line; drifting dust starts pulling together on the right.
2.2s the lead and CTAs are settled; by ~4s the dust has become the logo. On scroll the copy blurs away, the points travel on an arc and re-form as a giant "81", and the next section slides up.

ASK ME: the real hero headline, service names and case results (currently placeholders/drafts).
