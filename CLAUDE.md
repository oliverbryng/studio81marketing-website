Before designing, generating or animating anything, read MOTION.md in full.

Every colour, font, timing and motion value comes from that file.

The file sets the look, not the ambition. When I say go all out, go all out.

If something I ask for is not covered there, ask me rather than choosing for yourself.

When you have finished, check your own frames against MOTION.md, fix what fails, and only then show me.

## Project notes
- Client: Studio81 Marketing, built by OKD Web. Read brand.md for facts.
- Never invent services, clients, results, statistics or testimonials. Every client fact lives in `src/content/site.ts`, flagged `placeholder: true` and shown with `data-placeholder` (dashed underline in dev or with `?review`). Fill those, don't add new ones.
- Stack: React 19 + TypeScript + Vite 8, React Router 7, React Three Fiber (3D: glass "81" with MeshPhysicalMaterial transmission, custom env + shaders — no drei), GSAP 3 (ScrollTrigger, SplitText, @gsap/react), Lenis, self-hosted fonts via @fontsource-variable. `npm run dev` (port 5181) to preview, `npm run build` to build, `npm run preview` (port 5182) to serve the build.
- Structure: `src/content` (all copy), `src/lib` (motion helpers: gsap, scroll, stage, useReveals), `src/components/{layout,sections,ui,three}`, `src/pages`, `src/styles`. Resume notes: PROJECT_PROGRESS.md.
- Never deploy or publish without the user's permission.
- Original logo `5.png` stays untouched; the web copy lives in `public/brand/`.
- v7: `/` is the one-page landing (`src/pages/Landing.tsx`, outside the old Layout). It follows the client's reference template layout and uses the warm landing palette in MOTION.md → "v7 landing". The old site lives on under `/v6` and the inner routes.
