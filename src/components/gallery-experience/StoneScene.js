import { interval, smooth, patch } from "./timeline.mjs";
import { stoneGeometry, stoneFraming, stonePieceProgress } from "./stoneGeometry.mjs";

function polygon(context, points) {
  points.forEach(([x, y], i) => i ? context.lineTo(x, y) : context.moveTo(x, y));
  context.closePath();
}

export function createStoneScene(canvas, images, layoutName = "landscape") {
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Canvas unavailable");
  const geometry = stoneGeometry(layoutName);
  let textures = {}, surfaces, stones, framing;

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1800000 / Math.max(1, bounds.width * bounds.height)));
    const width = Math.round(bounds.width * ratio), height = Math.round(bounds.height * ratio);
    if (canvas.width === width && canvas.height === height && stones) return;
    canvas.width = width; canvas.height = height;
    framing = stoneFraming(width, height, layoutName);
    const transform = points => points.map(([x, y]) => [x * framing.scale + framing.offsetX, y * framing.scale + framing.offsetY]);
    Object.values(textures).forEach(t => { t.width = t.height = 0; });
    textures = Object.fromEntries(Object.entries(images).map(([key, image]) => {
      const texture = document.createElement("canvas"); texture.width = width; texture.height = height;
      const painter = texture.getContext("2d", { alpha: false });
      if (!painter) throw new Error("Texture canvas unavailable");
      painter.imageSmoothingEnabled = true; painter.imageSmoothingQuality = "high";
      painter.drawImage(image, framing.offsetX, framing.offsetY, geometry.layout.width * framing.scale, geometry.layout.height * framing.scale);
      return [key, texture];
    }));
    surfaces = geometry.surfaces.map(s => ({ ...s, quad: transform(s.quad), contour: transform(s.contour) }));
    stones = geometry.stones.map(s => ({ ...s, quad: transform(s.quad), outline: transform(s.outline) }));
  }

  function clip(shapes) { context.beginPath(); shapes.forEach(q => polygon(context, q)); context.clip(); }
  function material(texture, masks, boundaries = surfaces.map(s => s.quad)) {
    context.save(); clip(boundaries); clip(masks); context.drawImage(texture, 0, 0); context.restore();
  }
  function prepare(progress) {
    for (const surface of surfaces) {
      const masks = Array.from({ length: 5 }, (_, i) => {
        const spread = smooth(interval(progress, .12 + i * .008, .288 + i * .008));
        return patch(surface.quad, i / 5, 1 - spread, (i + 1) / 5, 1);
      });
      material(textures.prepared, masks, [surface.quad]);
    }
  }
  function install(progress) {
    const settled = [], moving = [];
    for (const [index, stone] of stones.entries()) {
      const amount = stonePieceProgress(progress, index, stones.length);
      if (amount === 1) settled.push(stone.quad);
      else if (amount > 0) moving.push({ stone, amount });
    }
    // A single union of settled cells preserves the photographed joints without
    // introducing a second grid or antialiased seams between neighbouring clips.
    const boundaries = surfaces.map(s => s.contour);
    if (settled.length) material(textures.finished, settled, boundaries);
    for (const { stone, amount } of moving) {
      const distance = (1 - amount) * 4 * framing.scale;
      context.save(); clip(boundaries);
      context.globalAlpha = Math.min(1, amount * 5);
      // A restrained contact shadow and a short approach to the wall. Relief
      // after settling is supplied by the sharp split-face photographic plate.
      context.fillStyle = `rgba(28,24,20,${.18 * (1 - amount)})`;
      context.beginPath(); polygon(context, stone.outline.map(([x, y]) => [x + distance * .35, y + distance * .4])); context.fill();
      context.translate(-distance * .35, -distance);
      clip(boundaries); clip([stone.outline]);
      context.drawImage(textures.finished, 0, 0); context.restore();
    }
  }
  function draw(progress) {
    if (!stones) return;
    // Plates are registered offline. Only the wall is modified; the patio,
    // glazing, plaster surround and daylight remain the original photograph.
    context.drawImage(progress >= .9 ? textures.finished : progress >= .32 ? textures.prepared : textures.initial, 0, 0);
    if (progress > .12 && progress < .32) prepare(progress);
    if (progress > .32 && progress < .9) install(progress);
  }
  return { resize, draw, dispose() {
    Object.values(textures).forEach(t => { t.width = t.height = 0; });
    textures = {}; surfaces = stones = undefined; canvas.width = canvas.height = 0;
  } };
}
