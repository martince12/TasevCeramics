import { interval, smooth, patch, planePoint, planeCoordinates, tileProgress, sceneFraming } from "./timeline.mjs";

const sourcePlanes = {
  // Measured from the finished plate. The side-wall ceiling lines intersect
  // the top of the image at x=80 and x=1442, NOT at the image's outer corners.
  left: [[0, -198 * 80 / 270], [350, 198], [350, 755], [0, 1024]],
  back: [[350, 198], [1188, 198], [1188, 755], [350, 755]],
  right: [[1188, 198], [1536, -198 * 94 / 254], [1536, 1024], [1188, 755]],
  floor: [[350, 755], [1188, 755], [1536, 1024], [0, 1024]],
};

// Protect only the actual frame, glass and handle. The old quadrilateral also
// copied the rough reveal and surrounding plaster over the completed ceramics.
const windowOpening = [[87, 68], [186, 132], [186, 351], [198, 357], [200, 390], [193, 403], [186, 400], [186, 580], [87, 596]];

function path(context, points) {
  context.beginPath();
  appendPolygon(context, points);
}

function appendPolygon(context, points) {
  points.forEach(([x, y], index) => index ? context.lineTo(x, y) : context.moveTo(x, y));
  context.closePath();
}

function bake(image, framing, width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { alpha: false });
  // All room planes share one affine framing. Clipping 640 triangles introduced
  // antialiased coverage gaps over this opaque canvas's black backing, even
  // with the former 0.45px overlap. One draw has no internal texture boundaries.
  const { scaleX, scaleY, offsetX, offsetY } = framing;
  context.drawImage(image, offsetX, offsetY, 1536 * scaleX, 1024 * scaleY);
  return canvas;
}

function geometry({ scaleX, scaleY, offsetX, offsetY }) {
  return Object.fromEntries(Object.entries(sourcePlanes).map(([name, quad]) => [
    name, quad.map(([x, y]) => [x * scaleX + offsetX, y * scaleY + offsetY]),
  ]));
}

export function createKitchenScene(canvas, images) {
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Canvas unavailable");
  let textures = {}, planes, tiles, width, height, framing;
  function resize() {
    const bounds = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1800000 / Math.max(1, bounds.width * bounds.height)));
    width = Math.round(bounds.width * ratio);
    height = Math.round(bounds.height * ratio);
    if (canvas.width === width && canvas.height === height && planes) return;
    canvas.width = width;
    canvas.height = height;
    framing = sceneFraming(width, height);
    planes = geometry(framing);
    Object.values(textures).forEach(texture => { texture.width = texture.height = 0; });
    textures = Object.fromEntries(Object.entries(images).map(([key, image]) => [key, bake(image, framing, width, height)]));
    tiles = [];
    for (const name of ["back", "left", "right", "floor"]) {
      const columns = name === "back" ? 6 : 4;
      for (let row = 3; row >= 0; row--) for (let column = 0; column < columns; column++) {
        // The photograph supplies its real grout. An inset here creates extra
        // untiled lines, including an unwanted strip at the room perimeter.
        tiles.push({ name, points: patch(planes[name], column / columns, row / 4, (column + 1) / columns, (row + 1) / 4) });
      }
    }
  }
  function layer(image, points, opacity = 1) {
    context.save();
    path(context, points);
    context.clip();
    context.globalAlpha = opacity;
    context.drawImage(image, 0, 0);
    context.restore();
  }
  function draw(progress) {
    if (!planes) return;
    const opening = windowOpening.map(([x, y]) => [x * framing.scaleX + framing.offsetX, y * framing.scaleY + framing.offsetY]);
    context.drawImage(textures.initial, 0, 0);
    const preparation = smooth(interval(progress, 0.12, 0.33));
    for (const name of ["left", "back", "right"]) {
      const plane = planes[name];
      if (preparation > 0) {
        // Broad overlapping trowel passes travel along each wall's own plane.
        for (let pass = 0; pass < 5; pass++) {
          const spread = smooth(interval(progress, 0.12 + pass * 0.025, 0.2 + pass * 0.025));
          if (spread > 0) layer(textures.prepared, patch(plane, pass / 5, 1 - spread, (pass + 1) / 5, 1));
        }
        const mesh = interval(progress, 0.16, 0.21) * (1 - interval(progress, 0.25, 0.32));
        if (mesh > 0) {
          context.save();
          path(context, plane);
          context.clip();
          context.globalAlpha = mesh * 0.42;
          context.strokeStyle = "#cbd1c2";
          context.lineWidth = Math.max(0.6, width / 1800);
          const offset = (1 - smooth(interval(progress, 0.16, 0.23))) * width * 0.012;
          context.translate(name === "right" ? -offset : offset, -offset);
          context.beginPath();
          for (let i = 0; i <= 64; i++) {
            for (const [a, b] of [[planePoint(plane, i / 64, 0), planePoint(plane, i / 64, 1)], [planePoint(plane, 0, i / 64), planePoint(plane, 1, i / 64)]]) {
              context.moveTo(...a); context.lineTo(...b);
            }
          }
          context.stroke(); context.restore();
        }
      }
    }
    const screed = smooth(interval(progress, 0.33, 0.5));
    if (screed > 0) layer(textures.prepared, patch(planes.floor, 0, 0, 1, screed));
    // Draw settled cells as one coverage mask. Shared edges cancel rather than
    // repeatedly antialiasing the prepared substrate between adjacent tiles.
    context.save();
    context.beginPath();
    tiles.forEach((tile, index) => {
      if (tileProgress(progress, index, tiles.length) === 1) appendPolygon(context, tile.points);
    });
    context.clip();
    context.drawImage(textures.finished, 0, 0);
    context.restore();
    tiles.forEach((tile, index) => {
      const placed = tileProgress(progress, index, tiles.length);
      if (!placed || placed === 1) return;
      const distance = (1 - placed) * width * 0.016;
      const dx = tile.name === "left" ? distance : tile.name === "right" ? -distance : 0;
      const dy = tile.name === "floor" ? -distance : distance * 0.35;
      context.save();
      path(context, planes[tile.name]);
      if (tile.name === "left") appendPolygon(context, opening);
      context.clip("evenodd");
      context.translate(dx, dy);
      if (tile.name === "left") {
        // Cut the opening out of the SOURCE as well as the destination, so a
        // moving tile cannot carry a second piece of window frame or handle.
        path(context, planes.left);
        appendPolygon(context, opening);
        context.clip("evenodd");
      }
      if (placed < 1) {
        path(context, tile.points);
        context.shadowColor = "#211c1866";
        context.shadowBlur = distance * 0.7;
        context.shadowOffsetY = distance * 0.4;
        context.fillStyle = "#bcb3a3";
        context.globalAlpha = Math.min(1, placed * 4);
        context.fill();
        context.shadowBlur = context.shadowOffsetY = 0;
      }
      layer(textures.finished, tile.points, Math.min(1, placed * 4));
      context.restore();
    });
    layer(textures.initial, opening);
    for (const x of [758, 797]) {
      const [px, py] = planePoint(planes.back, ...planeCoordinates(sourcePlanes.back, [x, 677]));
      context.save();
      context.beginPath();
      context.ellipse(px, py, 1536 * framing.scaleX * 0.007, 1024 * framing.scaleY * 0.012, 0, 0, Math.PI * 2);
      context.clip(); context.drawImage(textures.initial, 0, 0); context.restore();
    }
    // Resolve the painted ceiling and final detailing in the existing finishing
    // interval. Nothing from the unfinished plate is repainted AFTER this draw.
    if (progress > 0.85) {
      context.globalAlpha = smooth(interval(progress, 0.85, 0.9));
      context.drawImage(textures.finished, 0, 0);
      context.globalAlpha = 1;
    }
  }
  return { resize, draw, dispose() { Object.values(textures).forEach(texture => { texture.width = texture.height = 0; }); textures = {}; canvas.width = canvas.height = 0; } };
}
