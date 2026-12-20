# Kitchen immersive prototype

Branch: `experiment/immersive-gallery`. Route: `/gallery/kitchen`. No merge or deployment.

## Rendering decision

Option B: three coherent generated architectural plates, framed together using Canvas 2D with four construction surface masks. Individual ceramic patches translate a small distance into their surface, with staggered placement and temporary contact shadows. Preparation travels in wall-aligned trowel passes, a projected reinforcement grid settles and becomes embedded, and screed advances along the floor plane. This is a 2.5D compositing prototype, not a WebGL scene or a physically simulated renovation.

Three.js was considered but would require additional modeled architecture, calibrated PBR materials and lighting assets to match the generated plates' photographic quality. The chosen approach adds no dependencies and keeps the three active source assets to 380,974 bytes (about 372 KiB). Reflections and most lighting are baked into the imagery. The small final finishing blend resolves the painted ceiling and final detailing; the construction itself uses surface masks and individual tile movement, not full-frame slideshow transitions.

## Files and responsibilities

- `src/components/gallery-experience/GalleryExperience.js`: progressive enhancement, image loading, scene selection, lifecycle, navigation and normal-flow fallback imagery.
- `src/components/gallery-experience/KitchenScene.js`: room projection, responsive framing, material passes, mesh and tile rendering.
- `src/components/gallery-experience/ScrollTimeline.js`: passive scroll/resize listeners and isolated frame updates.
- `src/components/gallery-experience/timeline.mjs`: deterministic progress and perspective mathematics.
- `src/components/gallery-experience/gallery-experience.css`: kitchen-only visual treatment, sticky scene, text, controls and reduced-motion behavior.
- `src/data/galleryExperiences.js`: kitchen assets, phase boundaries, Macedonian copy and back destination.
- `src/app/gallery/[category]/page.js`: opt-in kitchen integration above the existing gallery. Other categories retain their existing rendered structure.
- `public/gallery-experience/kitchen/{unfinished,prepared,finished-taupe}.webp`: active conceptual artwork, separate from real project photos. The original `finished.webp` is retained as the reference for the material edit.
- `tests/gallery-experience.test.mjs`: timeline, projection, responsiveness and resource cleanup checks.
- `tests/redesign.test.cjs`: existing gallery total updated from 205 to 210 to account for the five previously added kitchen photos.

## Scroll and mobile behavior

The container is 550svh with a sticky 100svh scene: approximately 4.5 viewport heights of native scroll. Progress is the clamped distance through that container. Every scene value derives from progress, so stopping pauses and scrolling back reverses it without time-based interpolation or scroll interception. Text uses the same progress. The final composition is complete at 90% and holds until the sticky scene releases.

Rendering does not update React state. It schedules at most one frame per scroll event batch and avoids drawing again when progress is unchanged, including below the scene. Three responsive textures are baked on resize; repeated frames reuse them. DPR is capped at 1.5 and the canvas area at approximately 1.8 million pixels. Portrait framing uses a uniform cover scale with a horizontal offset placing the back/right corner at 64% of the viewport, clamped to the image bounds. This crops the sides instead of stretching the room. Every surface, texture, mesh, tile and architectural opening shares the same framing transform. The server-rendered poster uses the same scale and offset. Landscape framing preserves the approved prototype composition. Safe areas and small viewport units are used for controls and scene height.

The initial image is server rendered. Enhancement starts after all three small assets load. Reduced motion, missing Canvas/ResizeObserver support or loading/rendering failure leave normal-flow stage imagery and the real gallery available. All animation listeners, pending frames and offscreen textures are released on unmount or preference changes.

## Preservation

All 30 real kitchen photos retain their paths, quality, alt descriptions and existing lightbox. The category data and lightbox component are unchanged. The intro is explicitly labeled conceptual at the transition to actual work. The existing metadata generator, canonical, breadcrumb JSON-LD, sitemap, service text and footer remain. The page has one server-rendered H1. The back link goes to the existing `/#gallery` destination, independent of browser history.

Homepage appearance, local service page, other category experiences, pricing calculator, contact form, Resend and production configuration are untouched. The header exclusion applies only when `.immersive-kitchen` exists in the document.

## Original prototype validation and review limits

- `npm run lint` and `npm run build`: pass.
- `node --test tests/redesign.test.cjs tests/gallery-experience.test.mjs`: 16 passing tests, including the existing lightbox and navigation behavior.
- Built HTML verified for one H1, all 30 real image buttons, canonical, breadcrumb schema, back anchor, fallback content and footer. The other five category pages retain their original main wrapper and contain no immersive section.
- Renderer mathematics and resource allocation exercised at 320, 375, 390, 430, 768, 1024, 1440 and 1920 px widths with a mocked canvas. This is not a browser layout or visual test.
- Source plates were visually inspected. The browser access host was unavailable; native Chrome verification was blocked by a minimized window and concurrent user input. No browser screenshots were captured, and forward/reverse animation, responsive typography, native lightbox interactions and reduced-motion presentation have not been visually accepted.
- No actual-device performance or FPS result is claimed. Review is still needed on desktop and physical iOS/Android devices before expanding this prototype or deploying it.
- The generated images have minor material/detail variation; fixed openings and the ceiling are restored from the initial plate. Perspective seams and tile landing quality still require browser visual review.

## Focused rendering refinement — 2026-12-19

The diagonal artifacts were antialiased coverage gaps between the 640 individually clipped triangles used to bake each texture. Their existing 0.45px overlap did not eliminate partial coverage over the opaque offscreen canvas's black backing. A solid-white source reproduced the diagonal pattern in headless Chrome: 36,953 darkened pixels at 1440 × 900, with a minimum channel value of 180 instead of 255. No reinforcement mesh was active during that diagnostic.

The approved landscape mapping is affine across the complete image, so triangulation was unnecessary. Each texture now uses a single full-image draw with the shared framing transform. The same diagnostic produces zero darkened pixels, with a minimum value of 255. Texture sharpness, assets, intentional mesh and ceramic joints are retained; no blur or quality reduction was introduced.

Portrait screens use equal X/Y scale factors and centered cropping. Surface masks and fixed-opening masks use that same transform, including the plumbing-opening radii. The initial/fallback poster uses matching `object-fit: cover` in portrait. Landscape framing, the renovation timeline, text animation, controls and gallery remain unchanged.

Changed in this refinement: `KitchenScene.js`, `timeline.mjs`, `gallery-experience.css`, `tests/gallery-experience.test.mjs` and these notes. No assets or dependencies changed.

Validation:

- `npm run lint`, `npm run build` and all 19 tests passed.
- Headless Chrome captured initial, preparation, floor leveling, tile installation and finished stages at 320, 375, 390, 430, 768, 1440 and 1920 px; the renderer screenshots were visually inspected.
- The built page passed forward/reverse scroll checks at all seven widths. Returning to the preparation stage reproduced the same canvas pixel hash. No horizontal overflow occurred; all 30 gallery buttons and the `/#gallery` back link remained present.
- Reduced-motion fallback and portrait poster sizing passed browser checks. Built-page mobile and desktop screenshots were also inspected. This was desktop Chrome viewport emulation, not testing on a physical phone.
- Diagnostic scripts and captures are kept in ignored `out/immersive-refinement/`. The isolated built-page preview uses port 3100; port 3000 was already occupied by another server.
- No merge or deployment was performed.

## Wall coverage, mobile depth and materials refinement — 2026-12-20

The original finished plate was already fully tiled. The renderer caused the unfinished areas: it restored the initial image over an oversized window mask (including rough reveals and surrounding plaster), then over a ceiling polygon whose sloping edges cut across the side walls. The wall polygons also missed the actual ceiling intercepts, and inset tile cells left extra thin substrate lines at their edges.

`KitchenScene.js` now measures wall masks against the finished plate: back corners at x=350/1188, ceiling y=198, floor y=755; side-wall ceiling lines meet the top image edge at x=80/1442. The incorrect initial-ceiling restore is removed. The window mask protects only the frame, glass and handle, allowing the surrounding reveal to receive ceramics. Moving left-wall tiles exclude that opening in both source and destination coordinates, preventing a translated copy of the frame/handle. The existing final blend runs after the temporary opening restorations, so no unfinished material can be repainted over the completed room.

Tile cells reach their surface boundaries without artificial insets. Settled tiles share one combined clipping path, retaining the photograph's real grout without antialiased substrate seams between cells. The reinforcement mesh, tile order, placement motion, scroll timings and text animations are unchanged.

A horizontal crop achieves the requested mobile composition without new camera geometry or mobile assets. The back wall occupies the left of the frame and the right wall remains visible on the right, with the floor below. Zoom and equal X/Y scaling are unchanged. Desktop framing is unchanged.

Only the finished conceptual plate was edited, using the original finished image as the image-generation reference. New asset: `finished-taupe.webp` (1536 × 1024, 88,642 bytes, WebP quality 85). Its darker desaturated taupe ceramic floor retains grout, grain and daylight reflections; its ceiling is neutral matte off-white paint. Cream stone-look walls, window, plumbing, camera and light direction are retained. Initial/prepared assets and all real project photographs are unchanged. The floor uses this texture throughout the existing individual-tile installation, before the final reveal. No global color filter or blur was added.

Files changed for this refinement: `KitchenScene.js`, `timeline.mjs`, `gallery-experience.css`, `src/data/galleryExperiences.js`, the new finished asset, `tests/gallery-experience.test.mjs` and these notes.

Validation:

- `npm run lint`, `npm run build`, and all 20 existing/regression tests pass.
- Headless Chrome renderer and built-page captures inspected at 320, 375, 390, 430, 768, 1440 and 1920 px: initial, preparation/mesh, screed, partial wall tiling, partial floor tiling and finished stages.
- Every completed canvas matches a direct rendering of the finished asset pixel for pixel. The white-source diagonal-seam diagnostic still reports zero darkened pixels, minimum channel 255.
- Forward/reverse rendering, no horizontal overflow, all 30 project photos, back navigation, matching portrait poster/canvas framing and reduced-motion fallback pass browser checks.
- Captures and diagnostics are in ignored `out/immersive-materials/`; localhost preview is on port 3100.
- Browser verification used desktop Chrome viewport emulation. Physical iOS/Android devices and device performance were not tested. The existing generated plates remain a 2.5D visualization with baked lighting.
- No merge or deployment.

## Entry initialization and compact controls — 2026-12-20

The entry flash came from global `html { scroll-behavior: smooth }` applying to Next's route scroll-to-top. Next's installed route handler uses native scrolling and only temporarily disables smooth behavior when the root declares its matching data attribute, which this site does not. The kitchen timeline therefore sampled the outgoing homepage scroll position while the browser animated back to zero. Before the fix, repeated browser traces recorded 38–52 visible nonzero-progress frames per entry; one cold mobile entry reached progress 1 before rewinding.

The fix is scoped to `html:has(.immersive-kitchen)`: native route scrolling is instant on this page. Homepage smooth section scrolling remains unchanged. No custom history manipulation, forced scroll reset, timeout or loading screen was added. After assets load, a pending enhancement state reserves the existing scroll layout while retaining the unfinished poster. `ScrollTimeline` marks the experience ready only after it draws the first measured canvas frame and updates every text style together. Fresh entry starts at zero; history restoration can retain its saved progress without an exposed intermediate initialization frame.

The phase-number elements and their margin rules were removed. Headings, descriptions, bottom anchoring and fade/translation timing remain unchanged. The back button now measures approximately 95.94 × 47.25 px instead of 114.75 × 58.25 px (16% narrower, 19% shorter), with 11px text, a 19px arrow and smaller padding/gap. It keeps a minimum 44px touch target, its original position, visual style and destination.

Changed only `GalleryExperience.js`, `ScrollTimeline.js`, `gallery-experience.css`, the focused regression test and these notes. Scene rendering, framing, materials, assets, renovation timing, gallery data and SEO are unchanged.

Validation: lint, production build and all 21 tests pass. Headless Chrome checked three homepage-to-Kitchen entries at each of 320, 375, 390, 430, 768, 1440 and 1920 px: all 21 entries had zero visible nonzero-progress frames and no text flash. Native wheel scrolling starts the first heading's existing fade; forward/reverse canvas hashes match; browser Back restores the homepage gallery anchor and Forward restores the saved renovation progress. Phase numbers are absent, all five headings and 30 gallery photos remain, and reduced-motion fallback passes. Mobile and desktop screenshots were inspected. This used viewport emulation, not physical devices. Traces and captures are in ignored `out/immersive-entry/`. No merge or deployment.

## Asset provenance and prompts

Generated with the built-in `image_gen` tool. The project's `k26.jpg`, `k28.jpg`, `k29.jpg` and `k30.jpg` were visually inspected as construction-process references, not modified or used as animation frames. Both subsequent image edits used the same generated unfinished plate as their reference. Outputs were compressed to WebP quality 85 with the existing Sharp dependency; no package was added.

### Unfinished plate prompt

Create a photorealistic architectural renovation visualization base plate, landscape 1536x1024. One EMPTY modest rectangular kitchen under renovation, straight centered camera looking towards back wall, symmetrical single point perspective, camera at 1.6m, wide architectural lens with straight verticals. Back wall occupies x=25% to 75%, from y=15% to 65%. Left wall extends from left image edge to back wall, right wall mirrors it. Floor extends from back wall at y=65% down to bottom edge. Ceiling above. One tall narrow window on LEFT SIDE WALL upper half only, soft daylight enters from left, no window on back wall. Back wall blank except two small plumbing outlets low on wall. Damaged rough grey plaster walls, patches of old adhesive and exposed masonry, uneven dusty concrete floor. Calm warm neutral daylight, realistic ambient occlusion, tactile surfaces, premium architectural photography. No furniture, no people, no tools, no loose debris, no text or logos. The room itself occupies entire image. This base will receive perspective-correct animated plaster and tile surfaces. Keep room geometry exceptionally clear and simple.

### Prepared plate prompt

Edit this EXACT room photo into the intermediate prepared stage before ceramic tiling. Preserve the camera, room geometry, wall corners, ceiling, window frame and opening, two plumbing pipe outlets, daylight direction and composition EXACTLY pixel for pixel. Change ONLY wall and floor surface materials. All three walls now have clean level fine grey cementitious preparation plaster, subtle trowel textures, even surface. Floor now freshly completed smooth medium grey dry screed, level with subtle realistic cement grain, same left-side daylight patch. No tiles yet, no grid, no joints, no furniture, no people, no tools, no text. Photorealistic natural architecture photograph, same empty kitchen. Preserve original ceiling unchanged. Output same 1536x1024 landscape.

### Finished plate prompt

Edit this exact architectural image into its finished ceramic renovation stage. Preserve camera, all room boundaries and corners EXACTLY pixel for pixel, window frame position and size EXACTLY, ceiling and lighting direction unchanged, both plumbing outlets exactly unchanged. No furniture or objects added. Replace damaged wall surfaces with luxurious warm ivory limestone-look large-format porcelain tiles with extremely subtle natural stone detail, fine consistent 2mm warm grey grout joints, satin ceramic reflections. Tile ALL three walls up to ceiling, cutting precisely around the window and pipe openings. Back wall grid EXACTLY six equal columns and four equal rows, edge to edge within the back wall. Side wall grids align with the back wall horizontal joints. Floor pale warm greige porcelain tiles, four columns across and four rows deep in correct perspective from back wall to foreground; subtle daylight reflections. Clean precise edges, photorealistic architectural magazine quality. Keep every architectural edge and exact composition unchanged, the same empty kitchen, NOT a different room. No text, no people, no appliances. Output same landscape 1536x1024.
