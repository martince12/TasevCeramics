import { test } from "node:test";
import assert from "node:assert/strict";
import { bathroomFraming, bathroomSize, bathroomSurfaces, bathroomNiches, bathroomTileProgress, bathroomLighting } from "../src/components/gallery-experience/bathroomGeometry.mjs";
import { planePoint } from "../src/components/gallery-experience/timeline.mjs";
import { createBathroomScene } from "../src/components/gallery-experience/BathroomScene.js";

const viewports = [320, 375, 390, 430, 768, 1440, 1920].map(width => [width, width < 768 ? 844 : width === 768 ? 1024 : 900]);

test("bathroom cover keeps proportions, niches, partition and floor visible at every viewport", () => {
  for (const [width, height] of viewports) {
    const { scale, offsetX, offsetY } = bathroomFraming(width, height);
    assert.ok(offsetX <= 0 && offsetY <= 0);
    assert.ok(offsetX + bathroomSize.width * scale >= width - 1e-8);
    assert.ok(offsetY + bathroomSize.height * scale >= height - 1e-8);
    const transform = ([x, y]) => [x * scale + offsetX, y * scale + offsetY];
    for (const p of [...bathroomNiches.flatMap(n => n.outer), [979, 449], [1034, 811], [1295, 669]]) {
      const [x, y] = transform(p);
      assert.ok(x >= 0 && x <= width && y >= 0 && y <= height, `${width}: architectural feature ${p} cropped`);
    }
    for (const surface of bathroomSurfaces) {
      for (const uv of [[0, 0], [1, 0], [.25, .6], [.7, .3], [1, 1]]) {
        const source = transform(planePoint(surface.quad, ...uv));
        const geometry = planePoint(surface.quad.map(transform), ...uv);
        assert.ok(geometry.every((v, axis) => Number.isFinite(v) && Math.abs(v - source[axis]) < 1e-7), `${surface.id}: mask/texture mismatch`);
      }
    }
  }
});

test("partition, threshold and all five niche faces are independently clad and waterproofed", () => {
  for (const id of ["partition-inner", "partition-front", "partition-top", "threshold-top", "threshold-front", ...[0, 1].flatMap(i => ["back", "top", "right", "sill", "left"].map(part => `niche-${i}-${part}`))]) {
    const surface = bathroomSurfaces.find(surface => surface.id === id);
    assert.ok(surface?.wet && surface.columns * surface.rows > 0, id);
  }
  assert.equal(bathroomSurfaces.find(s => s.id === "main").wet, undefined, "dry vanity wall is not washed with waterproofing");
  assert.equal(bathroomSurfaces.find(s => s.id === "shower-pan").holes.length, 1, "drain stays open");
  assert.equal(bathroomSurfaces.find(s => s.id === "shower-back").holes.length, 3, "wall tiles exclude both niche openings and partition");
});

test("all bathroom tiles settle before final details, stagger and reverse deterministically", () => {
  for (const surface of bathroomSurfaces) {
    const count = surface.columns * surface.rows;
    for (let i = 0; i < count; i++) {
      assert.equal(bathroomTileProgress(.45, i, count, surface.install), 0);
      assert.equal(bathroomTileProgress(.85, i, count, surface.install), 1);
      assert.ok(bathroomTileProgress(.7, i, count, surface.install) >= bathroomTileProgress(.6, i, count, surface.install));
      assert.equal(bathroomTileProgress(0, i, count, surface.install), 0);
    }
    if (count > 1) {
      const middle = (surface.install[0] + surface.install[1]) / 2;
      assert.ok(bathroomTileProgress(middle, 0, count, surface.install) > bathroomTileProgress(middle, count - 1, count, surface.install));
    }
  }
  assert.equal(bathroomLighting(.88), 0);
  assert.ok(bathroomLighting(.91) > 0 && bathroomLighting(.91) < 1);
  assert.equal(bathroomLighting(.95), 1);
  assert.equal(bathroomLighting(1), 1, "completed lighting holds before gallery release");
});

test("bathroom bakes seamless uniform textures once per resize, bounds resolution and releases resources", () => {
  const previous = { window: globalThis.window, document: globalThis.document };
  const textures = [];
  const context = new Proxy({}, {
    get: (_, key) => key === "drawImage" ? () => {} : (...values) => values.forEach(value => {
      if (typeof value === "number") assert.ok(Number.isFinite(value), key);
    }), set: () => true,
  });
  globalThis.window = { devicePixelRatio: 3 };
  globalThis.document = { createElement: () => {
    const calls = [];
    const texture = { calls, getContext: () => ({ drawImage: (...args) => calls.push(args) }) };
    textures.push(texture);
    return texture;
  } };
  try {
    for (const [width, height] of viewports) {
      const canvas = { getContext: () => context, getBoundingClientRect: () => ({ width, height }) };
      const scene = createBathroomScene(canvas, { initial: {}, prepared: {}, waterproofed: {}, finished: {}, lit: {} });
      scene.resize();
      const count = textures.length;
      scene.resize();
      assert.equal(textures.length, count, "no baking without a size change");
      assert.ok(canvas.width * canvas.height <= 1803000);
      for (const texture of textures.slice(-5)) {
        assert.equal(texture.calls.length, 1);
        const [, x, y, w, h] = texture.calls[0];
        assert.ok(Math.abs(w / h - 2) < 1e-10, "no non-uniform stretching");
        assert.ok(x <= 0 && y <= 0 && x + w >= canvas.width - 1e-8 && y + h >= canvas.height - 1e-8);
      }
      for (const p of [0, .2, .38, .56, .68, .8, .85, .91, 1, .68, .38, 0]) scene.draw(p);
      scene.dispose();
      assert.equal(canvas.width, 0);
      assert.equal(canvas.height, 0);
    }
    assert.ok(textures.every(texture => texture.width === 0 && texture.height === 0));
  } finally { Object.assign(globalThis, previous); }
});
