# Pool immersive experience

Implemented on `experiment/immersive-gallery`, at `/gallery/pools`. Local preview: `http://localhost:3100/gallery/pools`. Nothing merged or deployed.

## Assets and framing

Ten generated, compressed WebP plates live in `public/gallery-experience/pools/`: `unfinished`, `prepared`, `waterproofed`, `dry-finished`, and `finished-with-water`, with the same five names under `mobile/`. Landscape sources are 1672 × 941; portrait sources are 768 × 2048. The portrait scene preserves the pool, both visible interior walls, coping, surrounding pavement, house and garden. Native source dimensions are retained; no enlargement or artificial sharpening is baked into the exports.

Generation prompts and provenance are recorded in `pool-asset-prompts.json`. `scripts/prepare-pool-assets.mjs` registers the generated material plates to the initial geometry, preserves the initial house/garden outside construction masks, retains outlets/drain, corrects mosaic scale, and exports WebP. It accepts the source directory and portrait waterproofing filename. The single missing outer column of the landscape water source is extended by one pixel without rescaling the architecture.

The Canvas and poster use the same uniform cover transformation. Portrait assets are selected by viewport aspect ratio; portrait vertical placement is 68%, keeping the entire pool visible while allowing sky/foreground cropping on tablets. Desktop uses centered landscape framing. Width and height are never independently stretched.

## Animation and rendering

The existing `GalleryExperience`, `ScrollTimeline`, perspective mathematics, Macedonian text animation, compact back button, scroll indicator and fallbacks are reused. `PoolScene.js` supplies the category-specific Canvas compositor; `poolGeometry.mjs` supplies corresponding landscape/portrait surfaces and phase intervals.

| Progress | Construction |
| --- | --- |
| 0–8% | Unfinished concrete pool and patio |
| 8–25% | Surface preparation and leveling |
| 25–40% | Waterproofing, restricted to the interior walls and bottom |
| 40–65% | Fine blue mosaic, installed in approximately 30 cm groups |
| 65–78% | Thirty coping segments across all four perimeter bands |
| 78–92% | Large exterior patio tiles, including the full portrait foreground |
| 92–96% | Stationary dry finished view |
| 96–99.5% | Clear water rising toward the rim |
| 99.5–100% | Finished hold before the real gallery |

The conceptual basin measures 6 × 3 × 1.4 m. Offline perspective mapping calibrates the mosaic at approximately 2 cm, with a 150 × 300 floor grid and 300 × 70 / 150 × 70 visible wall grids. Supersampled fine grout and restrained tile color variation are baked into the material plates; the low-frequency photographic lighting and reflections are retained. Runtime animation uses only 350 sheets, without drawing another visible sheet grid. Groups move a few pixels into place, respecting the basin boundary and all three openings.

Coping uses four connected trapezoidal bands with shared corner vertices. Visible front/right fascias install with their corresponding top pieces to retain thickness. Patio geometry extends beyond all visible pavement corners and clips against the garden and pool perimeter. The completed mosaic remains visible throughout coping and patio installation.

The final water is a photographic composite clipped to both the basin aperture and a scroll-driven rising plane. Its final level stays approximately 10 cm below the rim. Reflections and visible mosaic come from the prepared water plate; there is no fluid simulation or independent animation loop. Forward and reverse drawing are deterministic, and stopping scroll pauses all construction and water changes.

Five viewport-sized offscreen textures are cached once per resize. DPR is capped at 1.5 and raster area near 1.8 megapixels. Only the active orientation's five animation plates are requested by the renderer. Orientation changes detach and dispose the previous scene; stale successful or failed downloads cannot replace it. The initial server-rendered poster remains visible until the first measured Canvas frame. All caches are released on disposal.

## Files

Added:

- `src/components/gallery-experience/PoolScene.js`
- `src/components/gallery-experience/poolGeometry.mjs`
- `public/gallery-experience/pools/` — ten WebP assets
- `scripts/prepare-pool-assets.mjs`
- `tests/pool-experience.test.mjs`
- `docs/pool-asset-prompts.json` and this document

Changed:

- `src/data/galleryExperiences.js` — pool assets, captions and eight phases
- `src/app/gallery/[category]/page.js` — pool renderer registration
- `src/components/gallery-experience/GalleryExperience.js` — optional portrait assets and cancellation guard
- `src/components/gallery-experience/gallery-experience.css` — pool-scoped layout and shared interface selectors
- `tests/gallery-experience-loading.test.cjs` — portrait selection and stale-request coverage
- `tests/seo.http.cjs` — conceptual pool image count and picture-source validation

## Validation

- `npm run lint` and `npm run build`: passed.
- `node --test tests/*.test.mjs tests/*.test.cjs`: 43 passed.
- Production HTTP/SEO checks: 4 passed.
- Headless Chrome at 320, 375, 390, 430, 768, 1440 and 1920 px: eleven scene samples plus deterministic reverse, no horizontal overflow, correct source selection, real gallery/lightbox next/previous/Escape and focus restoration.
- Three homepage entries per viewport: zero intermediate scene/text flashes; first text fades in with native wheel input. Browser Back/Forward restores the gallery anchor and pool progress. The production preview passed all 21 visits.
- Native touch input in emulated mobile Chrome at DPR 3: forward/reverse scrolling at 320, 375, 390 and 430 px; centered indicator and touch target above 44 px.
- Reduced motion, blocked final asset and unavailable Canvas retain normal-flow conceptual stages and all 15 real project photos.
- White-texture renderer diagnostic: no dark shared-edge seams across all seven viewports and sampled construction phases. Real-image checks cover protected house/garden pixels, stationary dry/final holds, reverse rendering and completed phase coverage. Minor per-plate WebP compression differences are tolerated.
- Screenshots were captured for every sampled stage at all seven widths and visually inspected across desktop/mobile preparation, waterproofing, mosaic, coping, patio, dry and water views. Local evidence and diagnostic scripts are under ignored `out/immersive-pools/`.
- Metadata, canonical, JSON-LD, H1, all 15 photo URLs/alts, service copy and footer match the pre-change HTML. Sitemap and indexability tests pass. Twenty-seven approved scene, timeline, geometry and asset files remain byte-for-byte unchanged.

## Limits

This is a conceptual construction visualization, not installation guidance. Material dimensions are calibrated against the modeled pool and remain approximate in generated photography. Water refraction is baked into a photograph rather than physically simulated. Mobile validation used browser emulation, not physical iOS/Android hardware. Desktop source resolution is 1672 × 941, so larger displays resample it to fit; no generated asset was artificially upscaled. Diagnostic draw submission time was below 1 ms on this machine, which is not a cross-device frame-rate guarantee.
