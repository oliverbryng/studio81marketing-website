Before designing, generating or animating anything, read MOTION.md in full.

Every colour, font, timing and motion value comes from that file.

The file sets the look, not the ambition. When I say go all out, go all out.

If something I ask for is not covered there, ask me rather than choosing for yourself.

When you have finished, check your own frames against MOTION.md, fix what fails, and only then show me.

## Project notes
- Client: Studio81 Marketing, built by OKD Web. Read brand.md for facts.
- Never invent services, clients, results, statistics or testimonials. Every client-specific gap is marked in the HTML with `data-placeholder` and an "Awaiting content" label; fill those, don't add new ones.
- Stack: Vite (vanilla JS, no framework), GSAP (ScrollTrigger, SplitText), Lenis, self-hosted fonts via @fontsource. `npm run dev` to preview, `npm run build` to build.
- Original logo `5.png` stays untouched; the web copy lives in `public/brand/`.
