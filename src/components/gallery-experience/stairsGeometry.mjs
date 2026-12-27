import { interval, smooth, patch } from "./timeline.mjs";

export const stairsSize = { width: 1448, height: 1086 };
export const stairDimensions = { rise: 0.17, going: 0.30, width: 1.10, riserLift: 0.03, tileThickness: 0.01, adhesive: 0.008, overhang: 0.02 };
export const stairsPhases = { preparation: [.08, .20], risers: [.20, .37], riserSetting: [.37, .40], screed: [.40, .54], screedDrying: [.54, .57], treads: [.57, .75], terrace: [.75, .87] };

// Source-plate measurements, bottom to top. A riser is the FRONT face only.
// The white structural side on the right is deliberately absent from this list.
const fronts = [
  [[490,765],[786,789],[786,845],[490,815]],
  [[537,700],[821,719],[821,765],[537,746]],
  [[577,644],[850,660],[850,702],[577,684]],
  [[617,592],[877,605],[877,646],[617,633]],
  [[650,548],[902,556],[902,595],[650,584]],
  [[681,508],[925,514],[925,550],[681,544]],
];
const upperBack = [[708,504],[944,512]];
const vertical = fronts.map((q, i) => [(q[3][1] - q[0][1]) / (i ? .17 : .13), (q[2][1] - q[1][1]) / (i ? .17 : .13)]);
const up = (point, metres, scale) => [point[0], point[1] - metres * scale];

export const stairSteps = fronts.map((rawRiser, index) => {
  const [leftScale, rightScale] = vertical[index], nextScale = vertical[index + 1] || vertical[index];
  const back = fronts[index + 1] ? [fronts[index + 1][3], fronts[index + 1][2]] : upperBack;
  const rawTread = [back[0], back[1], rawRiser[1], rawRiser[0]];
  const raised = height => [up(back[0], height, nextScale[0]), up(back[1], height, nextScale[1]), up(rawRiser[1], height, rightScale), up(rawRiser[0], height, leftScale)];
  const riser = [up(rawRiser[0], .03, leftScale), up(rawRiser[1], .03, rightScale), rawRiser[2], rawRiser[3]];
  const screed = raised(stairDimensions.riserLift - stairDimensions.adhesive);
  const treadPlane = raised(stairDimensions.riserLift + stairDimensions.tileThickness);
  // v=1 is the riser face; extending by 2/30 preserves a physical 2 cm nose.
  const tread = patch(treadPlane, 0, 0, 1, 1 + stairDimensions.overhang / stairDimensions.going);
  const edge = [tread[3], tread[2], up(tread[2], -.01, rightScale), up(tread[3], -.01, leftScale)];
  const shadow = [edge[3], edge[2], up(edge[2], -.004, rightScale), up(edge[3], -.004, leftScale)];
  const screedSide = [screed[1], screed[2], rawTread[2], rawTread[1]];
  const treadSide = [treadPlane[1], treadPlane[2], rawTread[2], rawTread[1]];
  return { index, rawRiser, rawTread, riser, screed, screedSide, treadPlane, tread, treadSide, edge, shadow, verticalScale: [leftScale, rightScale] };
});

export const rawTerrace = [[807,493],[1404,485],[1393,520],[681,508]];
export const stairsTerrace = {
  raw: rawTerrace,
  screed: rawTerrace.map((p, i) => up(p, .022, i < 2 ? 175 : vertical[5][0])),
  finished: rawTerrace.map((p, i) => up(p, .04, i < 2 ? 175 : vertical[5][0])),
};

export function stairsFraming(width, height) {
  // The expanded plate shows more architecture. Independent camera choices
  // retain ~15% smaller stairs on desktop and a wider portrait composition.
  const scale = Math.max(width / stairsSize.width, height / stairsSize.height) * (width <= height ? 1.08 : 1.10);
  const offsetX = width <= height
    ? Math.min(0, Math.max(width - stairsSize.width * scale, width / 2 - 760 * scale))
    : (width - stairsSize.width * scale) / 2;
  return { scale, offsetX, offsetY: (height - stairsSize.height * scale) * .56 };
}

export function stairsPieceProgress(progress, index, count, phase) {
  const [start, end] = stairsPhases[phase], duration = Math.min(.035, (end - start) / 3);
  const begins = start + index / Math.max(1, count - 1) * (end - start - duration);
  return smooth(interval(progress, begins, begins + duration));
}

// Architectural regions that must remain the original plaster/ground. They are
// used by browser checks independently of the ceramic surface masks.
export const stairsProtectedPoints = [[900,700],[930,620],[1110,600],[1200,740],[750,300],[600,400],[850,350],[1220,900]];
