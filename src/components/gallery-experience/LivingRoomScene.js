import { interval, smooth, patch } from "./timeline.mjs";
import { livingRoomSize, livingRoomFloor, livingRoomFloorPlane, livingRoomTiles, livingRoomSkirting, livingRoomFraming, livingRoomPieceProgress } from "./livingRoomGeometry.mjs";

function polygon(context, points) {
  points.forEach(([x, y], index) => index ? context.lineTo(x, y) : context.moveTo(x, y));
  context.closePath();
}

export function createLivingRoomScene(canvas, images) {
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Canvas unavailable");
  let textures = {}, floor, plane, tiles, skirting, framing;

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1800000 / Math.max(1, bounds.width * bounds.height)));
    const width = Math.round(bounds.width * ratio), height = Math.round(bounds.height * ratio);
    if (canvas.width === width && canvas.height === height && floor) return;
    canvas.width = width; canvas.height = height;
    framing = livingRoomFraming(width, height);
    const transform = points => points.map(([x, y]) => [x * framing.scale + framing.offsetX, y * framing.scale + framing.offsetY]);
    Object.values(textures).forEach(texture => { texture.width = texture.height = 0; });
    textures = Object.fromEntries(Object.entries(images).map(([key, image]) => {
      const texture = document.createElement("canvas");
      texture.width = width; texture.height = height;
      const painter = texture.getContext("2d", { alpha: false });
      if (!painter) throw new Error("Texture canvas unavailable");
      // Single uniform image draw: no triangulated texture clipping seams.
      painter.drawImage(image, framing.offsetX, framing.offsetY, livingRoomSize.width * framing.scale, livingRoomSize.height * framing.scale);
      return [key, texture];
    }));
    floor = transform(livingRoomFloor); plane = transform(livingRoomFloorPlane);
    tiles = livingRoomTiles.map(transform);
    skirting = livingRoomSkirting.map(wall => ({ band: transform(wall.band), tiles: wall.tiles.map(transform) }));
  }

  function clip(points) {
    context.beginPath(); polygon(context, points); context.clip();
  }

  function material(boundary, texture, masks = [boundary]) {
    context.save(); clip(boundary);
    // One combined path for settled neighbours avoids shared-edge AA gaps.
    context.beginPath(); masks.forEach(mask => polygon(context, mask)); context.clip();
    context.drawImage(texture, 0, 0); context.restore();
  }

  function spread(progress, start, end, texture) {
    if (progress <= start) return;
    if (progress >= end) { material(floor, texture); return; }
    const masks = Array.from({ length: 4 }, (_, i) => {
      const pass = smooth(interval(progress, start + i * 0.008, end - (3 - i) * 0.008));
      return patch(plane, i / 4, 0, (i + 1) / 4, pass);
    });
    material(floor, texture, masks);
  }

  function install(boundary, pieces, progress, start, end, offset = 0, total = pieces.length, wall = false) {
    if (progress <= start) return;
    if (progress >= end) { material(boundary, textures.finished); return; }
    const placements = pieces.map((_, i) => livingRoomPieceProgress(progress, i + offset, total, start, end));
    const settled = pieces.filter((_, i) => placements[i] === 1);
    if (settled.length) material(boundary, textures.finished, settled);
    pieces.forEach((piece, i) => {
      const placed = placements[i];
      if (!placed || placed === 1) return;
      const distance = (1 - placed) * framing.scale * (wall ? 5 : 14);
      context.save(); clip(boundary);
      // Wall strips move along their plane, inside their physical 7 cm band.
      const slope = wall ? (boundary[2][1] - boundary[3][1]) / (boundary[2][0] - boundary[3][0]) : 0;
      context.translate(wall ? -distance : distance * 0.3, wall ? -distance * slope : -distance);
      clip(boundary); clip(piece);
      context.globalAlpha = Math.min(1, placed * 4);
      context.drawImage(textures.finished, 0, 0); context.restore();
    });
  }

  function draw(progress) {
    if (!floor) return;
    // Architecture is always the original plate. Only floor and physical
    // skirting bands can change, even during the final reveal or reverse scroll.
    context.drawImage(textures.initial, 0, 0);
    if (progress < 0.45) {
      spread(progress, 0.10, 0.25, textures.primed);
      spread(progress, 0.25, 0.45, textures.prepared);
    } else if (progress < 0.80) material(floor, textures.prepared);
    install(floor, tiles, progress, 0.45, 0.80);
    const total = skirting.reduce((sum, wall) => sum + wall.tiles.length, 0);
    let offset = 0;
    for (const wall of skirting) {
      install(wall.band, wall.tiles, progress, 0.80, 0.92, offset, total, true);
      offset += wall.tiles.length;
    }
  }

  return { resize, draw, dispose() {
    Object.values(textures).forEach(texture => { texture.width = texture.height = 0; });
    textures = {}; floor = undefined; canvas.width = canvas.height = 0;
  } };
}
