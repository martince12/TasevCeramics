import { test } from "node:test";
import assert from "node:assert/strict";
import { livingRoomFraming, livingRoomSize, livingRoomFloor, livingRoomFloorPlane, livingRoomTiles, livingRoomSkirting, livingRoomSkirtingHeight, livingRoomWallHeight, livingRoomPieceProgress } from "../src/components/gallery-experience/livingRoomGeometry.mjs";
import { planePoint, planeCoordinates } from "../src/components/gallery-experience/timeline.mjs";
import { createLivingRoomScene } from "../src/components/gallery-experience/LivingRoomScene.js";

const viewports = [320, 375, 390, 430, 768, 1440, 1920].map(width => [width, width < 768 ? 844 : width === 768 ? 1024 : 900]);

test("living room cover retains glazing, two wall planes, floor and skirting without stretching", () => {
  for (const [width, height] of viewports) {
    const { scale, offsetX, offsetY } = livingRoomFraming(width, height);
    const transform = ([x, y]) => [x * scale + offsetX, y * scale + offsetY];
    assert.ok(offsetX <= 0 && offsetY <= 0);
    assert.ok(offsetX + livingRoomSize.width * scale >= width - 1e-8);
    assert.ok(offsetY + livingRoomSize.height * scale >= height - 1e-8);
    for (const point of [[800, 500], [860, 510], [905, 515], [980, 520], [890, 830]]) {
      const [x, y] = transform(point);
      assert.ok(x > 0 && x < width && y > 0 && y < height, `${width}: room feature ${point} cropped`);
    }
    for (const wall of livingRoomSkirting) for (const uv of [[0, 0], [.25, .6], [.7, .3], [1, 1]]) {
      const source = transform(planePoint(wall.quad, ...uv));
      const geometry = planePoint(wall.quad.map(transform), ...uv);
      assert.ok(geometry.every((value, axis) => Math.abs(value - source[axis]) < 1e-7));
    }
  }
});

test("skirting is seven physical centimetres on each wall and stops at glazing and door jambs", () => {
  assert.ok(livingRoomSkirtingHeight <= 0.08);
  const heights = [];
  for (const wall of livingRoomSkirting) for (const piece of wall.tiles) {
    const coordinates = piece.map(p => planeCoordinates(wall.quad, p));
    for (const [, v] of coordinates.slice(0, 2)) assert.ok(Math.abs((1 - v) * livingRoomWallHeight - 0.07) < 1e-8);
    for (const [, v] of coordinates.slice(2)) assert.ok(Math.abs(v - 1) < 1e-8);
    heights.push(piece[3][1] - piece[0][1]);
    if (wall.id !== "adjoining-wall") for (const [x] of piece) {
      assert.ok(x >= 840 - 1e-8, "no skirting across glass");
      assert.ok(x <= 1521 + 1e-8 || x >= 1736 - 1e-8, "no skirting across doorway or jambs");
    }
  }
  assert.ok(Math.max(...heights) - Math.min(...heights) > 4, "height must change with wall perspective");
  assert.ok(livingRoomSkirting[0].band[1].every((n, axis) => Math.abs(n - livingRoomSkirting[1].band[0][axis]) < 1e-8), "corner strips meet");
  for (const point of livingRoomFloor) {
    const [u, v] = planeCoordinates(livingRoomFloorPlane, point);
    assert.ok(u >= 0 && u <= 1 && v >= 0 && v <= 1, `preparation misses ${point}`);
  }
});

test("floor tiles settle before the separate skirting phase; both rewind deterministically", () => {
  for (const [count, start, end] of [[livingRoomTiles.length, .45, .80], [livingRoomSkirting.reduce((n, s) => n + s.tiles.length, 0), .80, .92]]) {
    const p = (start + end) / 2;
    for (let i = 0; i < count; i++) {
      assert.equal(livingRoomPieceProgress(start, i, count, start, end), 0);
      assert.equal(livingRoomPieceProgress(end, i, count, start, end), 1);
      assert.equal(livingRoomPieceProgress(0, i, count, start, end), 0);
      const before = livingRoomPieceProgress(p, i, count, start, end);
      assert.ok(livingRoomPieceProgress(p + .02, i, count, start, end) >= before);
      assert.equal(livingRoomPieceProgress(p, i, count, start, end), before);
    }
    assert.ok(livingRoomPieceProgress(p, 0, count, start, end) > livingRoomPieceProgress(p, count - 1, count, start, end));
  }
});

test("living room bounds backing resolution, uses one uniform bake per image and frees it on teardown", () => {
  const previous = { window: globalThis.window, document: globalThis.document }, textures = [];
  const context = new Proxy({}, { get: (_, key) => (...values) => {
    if (key !== "drawImage") for (const value of values) if (typeof value === "number") assert.ok(Number.isFinite(value), key);
  }, set: () => true });
  globalThis.window = { devicePixelRatio: 3 };
  globalThis.document = { createElement: () => {
    const texture = { calls: [], getContext: () => ({ drawImage: (...args) => texture.calls.push(args) }) };
    textures.push(texture); return texture;
  } };
  try {
    for (const [width, height] of viewports) {
      const canvas = { getContext: () => context, getBoundingClientRect: () => ({ width, height }) };
      const scene = createLivingRoomScene(canvas, { initial: {}, primed: {}, prepared: {}, finished: {} });
      scene.resize(); const count = textures.length; scene.resize(); assert.equal(textures.length, count);
      assert.ok(canvas.width * canvas.height <= 1803000);
      for (const texture of textures.slice(-4)) {
        assert.equal(texture.calls.length, 1);
        const [, x, y, w, h] = texture.calls[0];
        assert.ok(Math.abs(w / h - 2) < 1e-10);
        assert.ok(x <= 0 && y <= 0 && x + w >= canvas.width - 1e-8 && y + h >= canvas.height - 1e-8);
      }
      for (const p of [0, .18, .35, .6, .79, .83, .88, .92, 1, .88, .6, .35, 0]) scene.draw(p);
      scene.dispose(); assert.equal(canvas.width, 0); assert.equal(canvas.height, 0);
    }
    assert.ok(textures.every(texture => texture.width === 0 && texture.height === 0));
  } finally { Object.assign(globalThis, previous); }
});
