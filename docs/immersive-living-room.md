# Living Room immersive experience

Route: `/gallery/living-room`. Branch: `experiment/immersive-gallery`. Local implementation only; no merge or deployment.

## Assets and architecture

Four coherent generated architectural plates live in `public/gallery-experience/living-room/`: `unfinished.webp`, `primed.webp`, `prepared.webp` and `finished.webp`. Each is 1774 × 887, quality-88 WebP. Combined size: 824,614 bytes (about 805 KiB). Original generated PNGs are retained; prompts, reference filenames and export details are recorded in `living-room-asset-prompts.json`.

All material edits referenced the same unfinished photograph. The exported stage images also retain its architecture: Canvas composites only the measured floor and, at completion, the physical skirting bands. Thus the static fallback has the same room and low skirting as the animation. These images are conceptual process illustrations, kept separate from the 26 existing real project photographs.

The implementation reuses `GalleryExperience`, native `ScrollTimeline`, the existing perspective helpers, text animation, image loading, compact back control, reduced-motion behavior and real gallery/lightbox. Kitchen and Bathroom renderer code, assets, framing, timing and material styles were not changed for this task. No dependencies, production settings or unrelated categories were changed.

## Living Room rendering

`LivingRoomScene.js` always draws the unfinished architectural plate first. Only the measured floor outline and low wall bands may receive new material. This keeps the walls, glazing, ceiling and doorway stable throughout forward and reverse animation.

The six scroll stages are:

1. **0–10%:** unfinished concrete, with the first text entering only after scrolling.
2. **10–25%:** restrained bonding primer spreads in staggered perspective-aligned floor passes.
3. **25–45%:** screed advances over the same floor plane, including the floor through the doorway.
4. **45–80%:** 13 source-grout-aligned ceramic pieces translate a short distance into their floor positions. The image supplies the grout, texture and daylight reflections.
5. **80–92%:** nine matching ceramic skirting pieces install along the painted wall pier, main wall and relevant walls beyond the doorway.
6. **92–100%:** the completed work holds before the sticky section releases into the real gallery.

Skirting is **0.07 m on 2.7 m wall planes**, calculated through each wall's homography. Its screen height changes with perspective. It stops at glazing and door jambs, meets at the back corner, and stays inside the 7 cm wall band even while moving. No wall cladding or fixed-pixel stripe is drawn. Source and destination clipping prevent moving floor pieces from copying wall or opening pixels.

Textures are baked with one uniform image draw per plate on resize. Settled neighboring tiles share a combined clipping path; the final floor uses its complete outline. There is no triangle texture projection, blur, added mesh, synthetic grout grid or global color filter.

## Responsive behavior, performance and preservation

One cover scale and offset transform both imagery and geometry. Portrait framing centers around source x=890, retaining glazing, the back corner, two painted wall planes, skirting and substantial foreground floor. The initial CSS poster uses the same crop. Landscape uses a centered cover crop. No independent X/Y scaling is used.

The existing 550svh section, 100svh sticky scene, passive scroll handling and one scheduled draw per changed frame are retained. No React state is updated on scroll. DPR is capped at 1.5, canvas area at approximately 1.8 million pixels; four viewport-sized texture canvases are reused and released on cleanup. The initial poster is server rendered; the remaining plates load after hydration. Reduced motion, missing Canvas or failed assets retain normal-flow stage images and the real gallery.

The Living Room opts into the existing early layout reservation and disables scroll anchoring within its own route. No new timer, loading screen or scroll interception was introduced. The back target remains `/#gallery`, the mobile indicator remains bottom-centered, and no numeric phase indicators are rendered.

Before/after HTML checks confirm unchanged metadata, canonical, structured data, meaningful single H1, real photo URLs/alts, service copy and footer. The sitemap and indexability checks pass. SEO tests now count conceptual images separately from real photographs and reflect the previously added five Kitchen photographs.

## Files for this addition

- Added: `src/components/gallery-experience/LivingRoomScene.js`, `livingRoomGeometry.mjs`, `tests/living-room-experience.test.mjs`, four Living Room WebPs, this document and `living-room-asset-prompts.json`.
- Integrated: `src/data/galleryExperiences.js`, `src/app/gallery/[category]/page.js`, `src/components/gallery-experience/GalleryExperience.js` and `gallery-experience.css`.
- Updated tests: `tests/gallery-experience-loading.test.cjs` recognizes the new scene import; `tests/seo.http.cjs` distinguishes conceptual imagery and project photos.
- Existing uncommitted Bathroom implementation and its earlier shared lifecycle fixes remain in the working tree; they are not a new Living Room redesign.

## Validation — 2026-12-24

- `npm run lint`: pass.
- `npm run build`: pass; all 16 generated pages completed.
- 33 focused/existing unit tests: pass, covering all three renderers, timeline, loading lifecycle, gallery/lightbox, navigation, calculator, contact and structured data.
- All four `tests/seo.http.cjs` production HTTP tests: pass, including public metadata, real-photo counts, sitemap, robots, 404s, icons, fonts and optimized images.
- Headless Chrome screenshots captured and visually reviewed at **320, 375, 390, 430, 768, 1440 and 1920 px**: initial, primer, screed, tile installation, full floor, skirting and finished stages. No horizontal overflow or stretched architecture.
- Renderer checks at all seven widths: deterministic reverse pixels, unchanged architecture outside the allowed material masks (one-channel-level rasterization tolerance), and no dark projection seams with synthetic white textures.
- Production navigation: **21 homepage-to-Living-Room entries**, all with progress zero and no text flash; native scrolling, first-text fade and browser Back/Forward restoration passed at all seven widths.
- Production page checks: all 26 real photos, lightbox next/previous/Escape/focus return, reduced motion, failed material download and unavailable Canvas passed.
- Native touch events in Chrome mobile emulation at **320, 375, 390 and 430 px**, DPR 3: forward/reverse scrolling, bottom-centered indicator and accessible back target passed.
- Kitchen navigation regression checks passed at 320, 390, 1440 and 1920 px; Bathroom checks passed at 320 and 390 px. Their renderer/framing unit tests also passed at all seven widths.
- `git diff --check`: pass. Browser evidence and local CDP harnesses are under ignored `out/immersive-living-room/`.

One development-server history run failed while work was in progress; an instrumented retry and all production-build history checks passed without changing the shared timeline. No unresolved failure was reproduced in the final build.

Browser verification was possible in desktop Chrome and mobile emulation. Physical iOS/Android hardware and device FPS/battery measurements were not tested. Material lighting is baked into generated photographs; this remains a conceptual Canvas 2.5D visualization rather than a construction simulation.
