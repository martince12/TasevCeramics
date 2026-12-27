import { interval, smooth, patch } from "./timeline.mjs";

export const livingRoomSize = { width: 1774, height: 887 };
export const livingRoomWallHeight = 2.7;
export const livingRoomSkirtingHeight = 0.07;

// Measured against the architectural source plate, including the floor visible
// through the doorway. Neither the glazing nor either door jamb is floor.
export const livingRoomFloor = [
  [0, 637], [825, 522], [840, 522], [905, 515], [1521, 564],
  [1537, 558], [1537, 499], [1725, 509], [1725, 585],
  [1736, 587], [1774, 590], [1774, 887], [0, 887],
];

// A floor plane reaching beyond the visible foreground, used for progressive
// primer/screed passes. Final coverage is clipped to the exact room outline.
export const livingRoomFloorPlane = patch([[905, 515], [2600, 650], [1700, 1330], [-1000, 780]], -0.03, -0.35, 1, 1);

const wallPlanes = [
  { id: "window-pier", quad: [[840, 198], [905, 219], [905, 515], [840, 522]], pieces: 1 },
  { id: "main-wall", quad: [[905, 219], [1521, 125], [1521, 564], [905, 515]], pieces: 5 },
  { id: "beyond-door", quad: [[1736, 92], [1774, 86], [1774, 590], [1736, 587]], pieces: 1 },
  { id: "adjoining-wall", quad: [[1537, 235], [1725, 215], [1725, 509], [1537, 499]], pieces: 2 },
];

// Physical height on each wall homography, never a constant screen-pixel band.
export const livingRoomSkirting = wallPlanes.map(wall => {
  const top = 1 - livingRoomSkirtingHeight / livingRoomWallHeight;
  return { ...wall, band: patch(wall.quad, 0, top, 1, 1), tiles: Array.from({ length: wall.pieces }, (_, i) =>
    patch(wall.quad, i / wall.pieces, top, (i + 1) / wall.pieces, 1)) };
});

function halfPlane(points, a, b, sign) {
  const distance = p => sign * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
  const result = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i], q = points[(i + 1) % points.length], dp = distance(p), dq = distance(q);
    if (dp >= 0) result.push(p);
    if ((dp < 0) !== (dq < 0)) {
      const t = dp / (dp - dq);
      result.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return result;
}

// Trace the source plate's grout rather than overlaying an unrelated grid. Each
// resulting polygon is one ceramic piece; the photograph supplies its joints.
const groutLines = [
  [[103, 638], [708, 887]], [[798, 649], [1106, 710]],
  [[599, 606], [1000, 539]], [[416, 762], [798, 649]],
  [[780, 887], [1405, 555]], [[1468, 887], [1667, 507]],
];
export const livingRoomTiles = groutLines.reduce((cells, [a, b]) => cells.flatMap(cell =>
  [halfPlane(cell, a, b, 1), halfPlane(cell, a, b, -1)].filter(part => part.length >= 3)),
[[[0, 499], [1774, 499], [1774, 887], [0, 887]]])
  .sort((a, b) => a.reduce((sum, p) => sum + p[1], 0) / a.length - b.reduce((sum, p) => sum + p[1], 0) / b.length);

export function livingRoomFraming(width, height) {
  const scale = Math.max(width / livingRoomSize.width, height / livingRoomSize.height);
  const offsetX = width <= height
    ? Math.min(0, Math.max(width - livingRoomSize.width * scale, width / 2 - 890 * scale))
    : (width - livingRoomSize.width * scale) / 2;
  return { scale, offsetX, offsetY: (height - livingRoomSize.height * scale) * 0.6 };
}

export function livingRoomPieceProgress(progress, index, count, start, end) {
  const duration = Math.min(0.045, (end - start) / 3);
  const begins = start + index / Math.max(1, count - 1) * (end - start - duration);
  return smooth(interval(progress, begins, begins + duration));
}
