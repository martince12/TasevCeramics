# Decorative stone immersive gallery

Route: `/gallery/stone`. Branch: `experiment/immersive-gallery`. Development preview: `http://localhost:3100/gallery/stone`. Nothing merged or deployed.

## Artwork and composition

Six final WebP assets are in `public/gallery-experience/stone/`: `unfinished.webp`, `prepared.webp`, `finished.webp`, plus matching filenames in `mobile/`. Landscape plates are 1672 × 941; portrait plates are 941 × 1672. The renderer's three active plates total approximately 835 KB on desktop or 762 KB in portrait.

The built-in image generation tool created coherent views of the same exterior feature wall, return and pier. The desktop framing shows the whole wall, roof, adjacent plaster, glazing, garden and neutral patio. Portrait artwork keeps a substantial wall area, its termination against plaster, corner depth and foreground visible. At 320 px, the outermost right pier is cropped while the main face and irregular left edge remain visible.

`docs/stone-asset-prompts.json` records prompts, source filenames, provider and registration coordinates. `scripts/prepare-stone-assets.mjs` registers material plates to the initial wall planes, retaining the original surroundings. Both views use the same landscape stone face mapped into their respective wall geometry, avoiding larger stone blocks in the independently generated portrait reference. Only material planes are reprojected; the building photograph is never independently stretched along X/Y.

## Reused architecture and construction

The implementation reuses `GalleryExperience`, `ScrollTimeline`, the existing homography helpers, cached Canvas compositing, Macedonian text animation, navigation, progressive loading and fallbacks. No dependencies were added. The shared component changes only register `StoneScene`; the existing portrait-asset workflow already handles orientation changes and stale requests.

The sticky section is 450svh, giving 3.5 viewport heights of native scroll travel:

| Progress | Visible work |
| --- | --- |
| 0–12% | Initial unfinished wall |
| 12–32% | Wall preparation and leveling |
| 32–90% | Staggered individual stone placement, from the bottom upward |
| 90–100% | Completed wall hold |

Preparation uses five staggered passes on each of three wall planes. It does not affect the existing patio, adjacent facade, sky, garden or glazing. There are no extra construction stages, floor work, mesh, waterproofing or skirting.

`stoneGeometry.mjs` precalculates 1,851 placements. Nominal lengths are 15 cm with small variations and cut end pieces; course heights vary between approximately 3.4 and 4.8 cm. Sixty shared course levels follow the wall and its two corners. Vertical joints are offset on alternating rows. The model uses 2 cm relief; the photographic split faces supply permanent grain, chipped edges, color variation and contact shadows. Moving pieces approach by only four source pixels, with a temporary restrained contact shadow and no bounce or rotation. Approximately one course is actively moving at a time.

The left termination follows a deliberate stepped contour with different endpoints for individual courses. The same contour clips the exported finished plate, settled stones and moving stones. Top, ground and structural corner boundaries remain fixed. Settled masks use one combined clip, avoiding separate antialiased edges between neighbours. The animation is controlled solely by scroll position, including reverse scrolling and the final hold.

## Responsive rendering and performance

Poster, textures and placement geometry use one uniform cover transformation per viewpoint. Desktop placement is centered; portrait uses 57% vertical positioning. There is no whole-image non-uniform stretching.

Three viewport-sized offscreen textures are cached on resize. DPR is capped at 1.5 and raster area near 1.8 megapixels. Geometry is calculated outside the draw loop; stones are Canvas masks, not DOM elements. The existing passive scroll listener requests a single frame only when necessary. Textures and canvas storage are released on disposal. Diagnostic draw submission averaged about 5–6 ms on this machine; this is not a physical-device frame-rate guarantee.

## Files added and changed

Added:

- `src/components/gallery-experience/StoneScene.js`
- `src/components/gallery-experience/stoneGeometry.mjs`
- `public/gallery-experience/stone/` — six WebP images
- `scripts/prepare-stone-assets.mjs`
- `tests/stone-experience.test.mjs`
- `docs/stone-asset-prompts.json` and this report

Changed:

- `src/components/gallery-experience/GalleryExperience.js` — renderer import and registration
- `src/data/galleryExperiences.js` — stone configuration, four text stages, assets and fallback captions
- `src/app/gallery/[category]/page.js` — stone experience selection
- `src/components/gallery-experience/gallery-experience.css` — opt-in stone selectors and framing
- `tests/gallery-experience-loading.test.cjs` — new renderer stub
- `tests/seo.http.cjs` — conceptual image count and portrait picture-source assertion

## Validation and preservation

- `npm run lint` and `npm run build`: passed.
- All 47 unit tests passed, including stone geometry, staggered courses, contour continuity, uniform framing, phase completion, deterministic reversal, texture caching, resolution bounds and cleanup.
- Production HTTP/SEO tests: four passed. Existing metadata, canonical, JSON-LD, H1, 19 real photo paths/alts, service copy and footer match the pre-change HTML. Sitemap and indexability remain intact.
- Headless Chrome tested 320, 375, 390, 430, 768, 1440 and 1920 px. Seven stage samples per width covered initial, preparation, prepared, early/middle/late installation and finished views. Screenshots were captured and visually inspected across every width.
- Forward/reverse pixel checks, gallery/lightbox next/previous/Escape and focus restoration passed. No horizontal overflow. Reduced motion, a blocked finished plate and unavailable Canvas retain normal-flow content and all 19 real photographs.
- Native touch input at DPR 3 passed at 320, 375, 390 and 430 px, including reverse scrolling, the bottom-centered indicator and a back-button touch target exceeding 44 px.
- Repeated homepage navigation checks cover three entries per viewport: progress starts at zero, no phase text flashes, and native wheel input introduces the first text smoothly. Browser Back/Forward restores the homepage anchor and scene progress. The harness waits for Back to complete before issuing Forward; issuing both during the same unfinished native traversal produced a test-timing failure and required no application change.
- Renderer diagnostics passed at all seven widths: no white-texture projection seams in static/preparation samples, unchanged surrounding sample pixels within WebP compression tolerance, stationary final hold, deterministic reversal and completed phase coverage. Intentional temporary stone contact shadows are distinct from projection seams.
- The five previously approved categories were compared against the previous production build at 390 and 1440 px, at three animation positions each. All 30 rendered pixel comparisons matched exactly. Thirty-nine approved scene, timeline, geometry and asset files also remain byte-for-byte unchanged.

Local browser scripts, screenshots and diagnostic results are retained under ignored `out/immersive-stone/`.

## Limits

The visualization demonstrates craftsmanship, not universal installation instructions. Stone dimensions and relief are approximate photographic representations rather than CAD measurements; placement masks use the physical model while texture irregularity is baked into the photograph. Validation used desktop Chrome with mobile emulation, not physical iOS/Android devices. The landscape source is 1672 × 941, so larger displays resample it to fit. Source canvases retain their generated native dimensions; local material registration does not change the building proportions.
