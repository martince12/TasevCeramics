export const clamp = (value) => Math.min(1, Math.max(0, value));
export const interval = (progress, start, end) => clamp((progress - start) / (end - start));
export const smooth = (value) => value * value * (3 - 2 * value);

export function sceneFraming(width, height) {
  if (width <= height) {
    // Keep the same cover scale, but frame the back/right corner at about 64%
    // of the viewport. Cropping changes composition, never room perspective.
    const scale = Math.max(width / 1536, height / 1024);
    const offsetX = Math.min(0, Math.max(width - 1536 * scale, width * 0.64 - 1188 * scale));
    return { scaleX: scale, scaleY: scale, offsetX, offsetY: (height - 1024 * scale) / 2 };
  }
  // Preserve the approved landscape composition exactly.
  return { scaleX: width / 1536, scaleY: height / 1024, offsetX: 0, offsetY: 0 };
}

export function scrollProgress(top, height, viewportHeight) {
  return clamp(-top / Math.max(1, height - viewportHeight));
}

// Homography from a unit square to a planar quadrilateral. Unlike bilinear
// interpolation, this preserves straight lines and perspective foreshortening.
export function planePoint(quad, u, v) {
  const [a, b, c, d] = quad;
  const dx1 = b[0] - c[0], dx2 = d[0] - c[0];
  const dy1 = b[1] - c[1], dy2 = d[1] - c[1];
  const dx3 = a[0] - b[0] + c[0] - d[0];
  const dy3 = a[1] - b[1] + c[1] - d[1];
  const denominator = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / denominator;
  const h = (dx1 * dy3 - dx3 * dy1) / denominator;
  const z = g * u + h * v + 1;
  return [
    ((b[0] - a[0] + g * b[0]) * u + (d[0] - a[0] + h * d[0]) * v + a[0]) / z,
    ((b[1] - a[1] + g * b[1]) * u + (d[1] - a[1] + h * d[1]) * v + a[1]) / z,
  ];
}

export function patch(quad, x0, y0, x1, y1) {
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([u, v]) => planePoint(quad, u, v));
}

export function planeCoordinates(quad, point) {
  const origin = planePoint(quad, 0, 0);
  // Recover the homography denominator from its four corner constraints.
  const [a, b, c, d] = quad;
  const dx1 = b[0] - c[0], dx2 = d[0] - c[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1];
  const dx3 = a[0] - b[0] + c[0] - d[0], dy3 = a[1] - b[1] + c[1] - d[1];
  const denominator = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / denominator, h = (dx1 * dy3 - dx3 * dy1) / denominator;
  const aa = b[0] - a[0] + g * b[0] - point[0] * g;
  const bb = d[0] - a[0] + h * d[0] - point[0] * h;
  const cc = b[1] - a[1] + g * b[1] - point[1] * g;
  const dd = d[1] - a[1] + h * d[1] - point[1] * h;
  const x = point[0] - origin[0], y = point[1] - origin[1];
  const det = aa * dd - bb * cc;
  return [(x * dd - bb * y) / det, (aa * y - x * cc) / det];
}

export function tileProgress(progress, index, count) {
  const start = 0.5 + (index / Math.max(1, count - 1)) * 0.29;
  return smooth(interval(progress, start, start + 0.06));
}
