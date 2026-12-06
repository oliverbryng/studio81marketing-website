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
- 3D: the brand number "81" as solid optical glass (real transmission/refraction, extruded from Fraunces italic) in a monochrome softbox rig, with soft light bars behind it that the glass bends. It rises into the light (2.6s, `power2.out`), leans toward the pointer, and on scroll swings to centre stage while the light sweeps across the bevels — never edge-on. Inner pages use glass words ("81", "hello.", "404"). Cards tilt at most 6deg toward the pointer and spring back over 600ms.
- Pinning is allowed in exactly three places: the hero (150%, glass "81" to centre stage), the work gallery (horizontal) and the home "From product to everywhere" 3D story (one camera move: product → design → advertising → websites → growth, captions crossfade per chapter). Nowhere else.
- "How we work" (Services, Studio): four verbs set huge and sticky; the one you are reading lights up in italic. No numbered boxes.
- Hover: rows fill with ink from the bottom (500ms) and invert; buttons are magnetic (max 12px pull, `power3.out` 0.6s back).
- Cursor: the system cursor. No custom cursor ring.
- Reduced motion: no loader, pins, splits or magnetism. The glass "81" is drawn once, at rest, and 200ms fades only.

## 5. Texture and finish
- Animated film grain over the whole page at 5% opacity (8 steps/s).
- The motif is a studio product shot: the number 81 in glass under softbox light. Placeholder art is an empty, softly lit photo studio (cyc wall, horizon, pool of light).
- No decorative line work: no nested-frame tunnels, outlined/stroked numerals, circled icons, round CTA discs, scroll-cue lines or eyebrow rules. Square corners except pills.

## 6. Never
1. Never bounce or overshoot.
2. Never pin anything except the hero, the work gallery and the 3D product story.
3. Never animate layout properties, with one exception: accordion panels use `grid-template-rows 0fr → 1fr` (700ms) because content height is unknown.
4. Never block reading: the loader is 1.5s or less, once per session, and the hero headline is readable by 2.2s.
5. Never add colour, even in 3D lighting.
6. Never reintroduce "AI template" tells: wireframe tunnels, rings around the cursor, circular CTA badges, outlined display text, scrolling word marquees/tickers, numbered "N steps" card grids.

## 7. One example done right (hero, first visit)
0.0s ink and grain; the counter starts at 00. 1.1s it reads 81. 1.15s the loader lifts.
1.3s headline characters rise line by line; on the right the glass "81" rises into the light.
2.2s the lead and CTAs are settled. On scroll the copy blurs away, the glass swings to centre stage and grows as the light sweeps across it, and the next section slides up.

ASK ME: the real hero headline, service names and case results (currently placeholders/drafts).

## v7 landing (`/`) — approved by the user as the new base
The user asked for the layout of their reference template, so the landing has its own palette, scoped to `.lp` in `landing.css`:
white #ffffff, ink #141414 / #1c1a19, soft text #5f5a56, grey cards #f2f1ef, hairline #e6e3df, warm taupe #8e8279 / #a59a91.
Type: Geist 500 with tight tracking (-0.045em) for titles, one Fraunces italic accent per title. Card radius clamp(16px, 1.6vw, 24px); pill buttons 46px.
Motion: titles reveal by line (data-split="lines"), cards fade + rise (data-reveal), hero words rise in masks, the hero picture sinks on scroll. No marquees, no step grids, no invented numbers.
