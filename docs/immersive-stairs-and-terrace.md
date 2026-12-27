# Stairs and Terrace immersive experience

Route: `/gallery/stairs-and-terrace`. Branch: `experiment/immersive-gallery`.

The final user refinement removes all stair and terrace skirting. The wider scene, plaster walls and structural stair side, ceramic risers, tread noses and terrace remain. No other gallery scene was redesigned.

## Construction and rendering

The existing `GalleryExperience`, passive scroll timeline, Canvas 2D compositor, compact back button, Macedonian text, native history handling, reduced-motion and failure fallbacks are reused. The section is 600svh, giving approximately five viewport heights of scroll travel. It has no autoplay or forced drying delay.

| Progress | Construction |
| --- | --- |
| 0–8% | Unfinished concrete |
| 8–20% | Substrate preparation |
| 20–37% | All six front ceramic risers |
| 37–40% | Stationary riser-setting hold |
| 40–54% | Separate tread and terrace screed filling |
| 54–57% | Stationary screed-drying hold |
| 57–75% | Individual ceramic treads and noses |
| 75–87% | Terrace ceramic |
| 87–100% | Completed scene; natural release into the real gallery |

Each step has independent raw tread, front riser, raised screed, final tread, ceramic edge and contact-shadow geometry. Risers stand 3 cm above the old tread; screed leaves 8 mm adhesive plus 10 mm ceramic below the final surface. Tread projection extends 2 cm beyond the riser using its local 30 cm going. These are illustrative physical proportions calibrated to a conceptual photograph, not surveyed construction drawings. No metal profiles are drawn. Thin exposed buildup at the right edge uses plaster, not ceramic.

Source plates are registered offline to whole planar surfaces, avoiding independently clipped texture triangles. At runtime every plate receives one uniform image transform, shared by all surface geometry and masks. Moving pieces clip both their destination and source boundaries. Front risers occlude screed behind them.

## Assets and framing

Five final WebP plates live in `public/gallery-experience/stairs-and-terrace/`: `unfinished`, `prepared`, `risers-installed`, `screed-complete`, and `finished`. They total approximately 1.73 MiB. Full built-in image-generation prompts and provenance are in `stairs-asset-prompts.json`; original PNGs remain in the generation directory. Customer photos are untouched.

The wider architectural reference reduces apparent stair width by approximately 15% on desktop and 17% on portrait screens. Desktop and portrait use separate camera focus settings with a single uniform scale. Poster CSS matches the Canvas framing. Side cropping remains on narrow screens, while several steps, the adjacent wall, terrace and plaster side stay visible.

The image tool returned native 1448 × 1086 plates, including for the higher-resolution request. Assets retain that native resolution; no artificial sharpening or enlarged raster export was used. This limits fine detail at large/high-density displays. Rendering is capped at DPR 1.5 and roughly 1.8 million backing pixels; five viewport textures are baked only on resize and released on teardown. Scroll updates do not trigger React renders or a continuous animation loop.

## Files and preservation

Added: `StairsAndTerraceScene.js`, `stairsGeometry.mjs`, `scripts/prepare-stairs-assets.mjs`, five WebPs, focused stairs tests, and these documentation/provenance files.

Integrated through `src/app/gallery/[category]/page.js`, `GalleryExperience.js`, `galleryExperiences.js`, and scoped gallery CSS. `ScrollTimeline.js` adds an opt-in short text fade for the two drying captions; existing category fade timing is unchanged. Loading-test imports and SEO conceptual-image expectations include the new category.

All 72 real stair/terrace photographs, their URLs and alt text, category H1, service copy, footer, metadata, canonical and structured data were compared against the pre-change response and retained. Nineteen approved Kitchen, Bathroom and Living Room renderer, geometry and asset files matched their pre-task hashes. Existing uncommitted Bathroom and Living Room work was preserved.

## Verification

Browser checks cover 320, 375, 390, 430, 768, 1440 and 1920 px, construction stages, reverse-scroll pixels, poster alignment, overflow, gallery/lightbox navigation, Escape/focus restoration, reduced motion, failed assets and missing Canvas. Repeated homepage entry and Back/Forward were exercised three times per width without intermediate-frame or phase-text flashes. Native touch forward/reverse checks use DPR 3 mobile emulation. Browser screenshots are local QA artifacts under `out/immersive-stairs/`.

No merge or deployment was performed. Development preview: `http://localhost:3100/gallery/stairs-and-terrace`.

Final checks after removing skirting: `npm run lint`, `npm run build`, and all 38 unit tests passed. Four production HTTP/SEO tests passed. The final page passed all seven viewport checks, including reverse scrolling, lightbox interactions and fallback behavior. Desktop and mobile screenshots were visually inspected with no skirting remaining.
