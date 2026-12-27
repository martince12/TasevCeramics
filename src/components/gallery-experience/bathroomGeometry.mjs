import { interval, smooth } from "./timeline.mjs";

export const bathroomSize = { width: 1774, height: 887 };
export const bathroomNiches = [
  { outer: [[1153, 310], [1274, 310], [1274, 383], [1153, 383]], inner: [[1162, 318], [1262, 318], [1262, 375], [1162, 375]] },
  { outer: [[1153, 408], [1274, 408], [1274, 481], [1153, 481]], inner: [[1162, 416], [1262, 416], [1262, 473], [1162, 473]] },
];

const partition = [[979, 449], [1040, 431], [1080, 431], [1080, 669], [1034, 779], [1034, 811], [979, 811]];
const showerOutline = [[979, 449], [1040, 431], [1080, 431], [1080, 669], [1295, 669], [1411, 780], [1411, 811], [979, 811]];

function circle(x, y, radius) {
  return Array.from({ length: 24 }, (_, i) => [x + Math.cos(i * Math.PI / 12) * radius, y + Math.sin(i * Math.PI / 12) * radius]);
}
const pipes = [circle(506, 582, 9), circle(548, 582, 9), circle(528, 648, 12)];
const drain = [[1141, 678], [1276, 678], [1280, 687], [1141, 687]];
export const bathroomOpenings = [...pipes, drain];

// Coordinates measured against the source plates. Hidden portions of the room
// planes extend behind the masonry; holes prevent them painting over its faces.
export const bathroomSurfaces = [
  { id: "main", quad: [[0, -51], [1076, 152], [1076, 716], [0, 832]], holes: [partition, ...pipes], columns: 4, rows: 4, install: [0.45, 0.65] },
  { id: "shower-back", quad: [[1076, 152], [1295, 152], [1295, 669], [1076, 669]], holes: [partition, ...bathroomNiches.map(n => n.outer)], wet: true, columns: 2, rows: 4, install: [0.48, 0.67] },
  { id: "right", quad: [[1295, 152], [1774, -340], [1774, 1227], [1295, 669]], wet: true, columns: 4, rows: 4, install: [0.51, 0.70] },
  { id: "floor", quad: [[0, 832], [1295, 684], [1774, 1204], [0, 1204]], holes: [showerOutline], wet: true, floor: true, columns: 6, rows: 3, install: [0.71, 0.84] },
  { id: "shower-pan", quad: [[1080, 669], [1295, 669], [1387, 763], [1034, 779]], holes: [drain], wet: true, floor: true, columns: 4, rows: 3, install: [0.70, 0.81] },
  { id: "partition-inner", quad: [[1034, 451], [1080, 431], [1080, 669], [1034, 779]], wet: true, columns: 2, rows: 4, install: [0.64, 0.77] },
  { id: "partition-front", quad: [[979, 449], [1034, 451], [1034, 811], [979, 811]], wet: true, columns: 1, rows: 4, install: [0.66, 0.78] },
  { id: "partition-top", quad: [[1040, 431], [1080, 431], [1034, 451], [979, 449]], wet: true, columns: 3, rows: 1, install: [0.68, 0.79] },
  { id: "threshold-top", quad: [[1034, 779], [1387, 763], [1411, 780], [1034, 782]], wet: true, columns: 4, rows: 1, install: [0.76, 0.83] },
  { id: "threshold-front", quad: [[1034, 782], [1411, 780], [1411, 811], [1034, 811]], wet: true, columns: 4, rows: 1, install: [0.77, 0.84] },
  ...bathroomNiches.flatMap(({ outer: o, inner: n }, index) => [
    { part: "back", quad: n, columns: 2, rows: 2 },
    { part: "top", quad: [o[0], o[1], n[1], n[0]], columns: 2, rows: 1 },
    { part: "right", quad: [n[1], o[1], o[2], n[2]], columns: 1, rows: 1 },
    { part: "sill", quad: [n[3], n[2], o[2], o[3]], columns: 2, rows: 1 },
    { part: "left", quad: [o[0], n[0], n[3], o[3]], columns: 1, rows: 1 },
  ].map(surface => ({ ...surface, id: `niche-${index}-${surface.part}`, wet: true, niche: true, install: [0.61 + index * 0.035, 0.73 + index * 0.035] }))),
];

export function bathroomFraming(width, height) {
  const scale = Math.max(width / bathroomSize.width, height / bathroomSize.height);
  const offsetX = width <= height
    ? Math.min(0, Math.max(width - bathroomSize.width * scale, width / 2 - 1144 * scale))
    : (width - bathroomSize.width * scale) / 2;
  return { scale, offsetX, offsetY: (height - bathroomSize.height * scale) * 0.6 };
}

export function bathroomTileProgress(progress, index, count, [start, end]) {
  const duration = 0.045;
  const begins = start + index / Math.max(1, count - 1) * (end - start - duration);
  return smooth(interval(progress, begins, begins + duration));
}

export const bathroomLighting = progress => smooth(interval(progress, 0.88, 0.95));
