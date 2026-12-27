import { interval, smooth, patch, planePoint } from "./timeline.mjs";
import { bathroomSize, bathroomSurfaces, bathroomNiches, bathroomOpenings, bathroomFraming, bathroomTileProgress, bathroomLighting } from "./bathroomGeometry.mjs";

function polygon(context, points) {
  points.forEach(([x, y], index) => index ? context.lineTo(x, y) : context.moveTo(x, y));
  context.closePath();
}

export function createBathroomScene(canvas, images) {
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Canvas unavailable");
  let textures = {}, surfaces, openings, niches, framing, width, height;

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1800000 / Math.max(1, bounds.width * bounds.height)));
    const nextWidth = Math.round(bounds.width * ratio), nextHeight = Math.round(bounds.height * ratio);
    if (canvas.width === nextWidth && canvas.height === nextHeight && surfaces) return;
    width = canvas.width = nextWidth;
    height = canvas.height = nextHeight;
    framing = bathroomFraming(width, height);
    const transform = points => points.map(([x, y]) => [x * framing.scale + framing.offsetX, y * framing.scale + framing.offsetY]);
    Object.values(textures).forEach(texture => { texture.width = texture.height = 0; });
    textures = Object.fromEntries(Object.entries(images).map(([key, image]) => {
      const texture = document.createElement("canvas");
      texture.width = width; texture.height = height;
      const painter = texture.getContext("2d", { alpha: false });
      if (!painter) throw new Error("Texture canvas unavailable");
      // One affine image draw: no triangulation or antialiased texture seams.
      painter.drawImage(image, framing.offsetX, framing.offsetY, bathroomSize.width * framing.scale, bathroomSize.height * framing.scale);
      return [key, texture];
    }));
    surfaces = bathroomSurfaces.map(surface => {
      const quad = transform(surface.quad), tiles = [];
      for (let row = surface.rows - 1; row >= 0; row--) for (let col = 0; col < surface.columns; col++) {
        tiles.push(patch(quad, col / surface.columns, row / surface.rows, (col + 1) / surface.columns, (row + 1) / surface.rows));
      }
      return { ...surface, quad, holes: (surface.holes || []).map(transform), tiles };
    });
    openings = bathroomOpenings.map(transform);
    niches = bathroomNiches.map(niche => transform(niche.outer));
  }

  function clipSurface(surface) {
    context.beginPath(); polygon(context, surface.quad); context.clip();
    if (surface.holes.length) {
      // Intersect separately so holes outside a surface cannot add coverage.
      context.beginPath(); context.rect(-width * 2, -height * 2, width * 5, height * 5);
      surface.holes.forEach(hole => polygon(context, hole)); context.clip("evenodd");
    }
  }

  function material(surface, texture, masks) {
    context.save(); clipSurface(surface);
    context.beginPath(); masks.forEach(mask => polygon(context, mask)); context.clip();
    context.drawImage(texture, 0, 0); context.restore();
  }

  function prepare(progress) {
    for (const surface of surfaces) {
      const start = surface.floor ? 0.19 : surface.niche ? 0.15 : 0.10;
      const spread = smooth(interval(progress, start, 0.30));
      if (!spread) continue;
      const masks = Array.from({ length: surface.niche ? 2 : 4 }, (_, i) => {
        const count = surface.niche ? 2 : 4;
        const pass = smooth(interval(progress, start + i * 0.012, 0.26 + i * 0.012));
        return surface.floor ? patch(surface.quad, i / count, 0, (i + 1) / count, pass) : patch(surface.quad, i / count, 1 - pass, (i + 1) / count, 1);
      });
      material(surface, textures.prepared, masks);
      const mesh = interval(progress, 0.12, 0.16) * (1 - interval(progress, 0.21, 0.28));
      if (mesh > 0 && !surface.floor && !surface.niche && ["main", "shower-back", "right", "partition-inner"].includes(surface.id)) {
        context.save(); clipSurface(surface);
        context.globalAlpha = mesh * 0.35; context.strokeStyle = "#c5cdc8";
        context.lineWidth = Math.max(0.6, framing.scale * 0.7);
        const distance = (1 - smooth(interval(progress, 0.12, 0.19))) * framing.scale * 12;
        context.translate(-distance, -distance); context.beginPath();
        for (let i = 0; i <= 36; i++) for (const [a, b] of [[planePoint(surface.quad, i / 36, 0), planePoint(surface.quad, i / 36, 1)], [planePoint(surface.quad, 0, i / 36), planePoint(surface.quad, 1, i / 36)]]) {
          context.moveTo(...a); context.lineTo(...b);
        }
        context.stroke(); context.restore();
      }
    }
  }

  function waterproof(progress) {
    for (const surface of surfaces.filter(surface => surface.wet)) {
      const masks = [];
      for (let pass = 0; pass < 4; pass++) {
        const spread = smooth(interval(progress, 0.30 + pass * 0.018, 0.385 + pass * 0.018));
        if (spread) masks.push(surface.floor
          ? patch(surface.quad, pass / 4, 0, (pass + 1) / 4, spread)
          : patch(surface.quad, pass / 4, 1 - spread, (pass + 1) / 4, 1));
      }
      if (masks.length) material(surface, textures.waterproofed, masks);
    }
  }

  function install(progress) {
    for (const surface of surfaces) {
      const placements = surface.tiles.map((_, index) => bathroomTileProgress(progress, index, surface.tiles.length, surface.install));
      const settled = surface.tiles.filter((_, index) => placements[index] === 1);
      // Adjacent settled cells share a single clip. The plate supplies the grout.
      if (settled.length) material(surface, textures.finished, settled);
      surface.tiles.forEach((tile, index) => {
        const placed = placements[index];
        if (!placed || placed === 1) return;
        const distance = (1 - placed) * framing.scale * (surface.niche ? 4 : 13);
        const dx = surface.id === "right" ? -distance : surface.niche ? distance * 0.2 : distance * 0.4;
        const dy = surface.floor ? -distance : distance * 0.3;
        context.save(); clipSurface(surface); context.translate(dx, dy);
        // Source AND destination cutouts keep moving cells from copying pipes,
        // drain pixels, niche openings or masonry silhouettes into the room.
        clipSurface(surface);
        context.beginPath(); polygon(context, tile);
        context.globalAlpha = Math.min(1, placed * 4);
        context.shadowColor = "#16171766"; context.shadowBlur = distance * 0.6; context.shadowOffsetY = distance * 0.35;
        context.fillStyle = "#a6a29a"; context.fill();
        context.shadowBlur = context.shadowOffsetY = 0;
        context.clip(); context.drawImage(textures.finished, 0, 0); context.restore();
      });
    }
  }

  function draw(progress) {
    if (!surfaces) return;
    // These are completed substrates, not crossfade-only construction phases:
    // their preceding intervals install material through individual plane masks.
    context.drawImage(progress >= 0.45 ? textures.waterproofed : progress >= 0.30 ? textures.prepared : textures.initial, 0, 0);
    if (progress > 0.10 && progress < 0.30) prepare(progress);
    if (progress > 0.30 && progress < 0.45) waterproof(progress);
    if (progress > 0.45) install(progress);
    context.save(); context.beginPath(); openings.forEach(opening => polygon(context, opening)); context.clip();
    context.drawImage(textures.initial, 0, 0); context.restore();
    if (progress > 0.85) {
      context.globalAlpha = smooth(interval(progress, 0.85, 0.88));
      context.drawImage(textures.finished, 0, 0); context.globalAlpha = 1;
    }
    const lighting = bathroomLighting(progress);
    if (lighting > 0) {
      context.save(); context.beginPath(); niches.forEach(niche => polygon(context, niche)); context.clip();
      context.globalAlpha = lighting; context.drawImage(textures.lit, 0, 0); context.restore();
    }
  }

  return { resize, draw, dispose() {
    Object.values(textures).forEach(texture => { texture.width = texture.height = 0; });
    textures = {}; surfaces = undefined; canvas.width = canvas.height = 0;
  } };
}
