import { test } from "node:test";
import assert from "node:assert/strict";
import { scrollProgress, planePoint, planeCoordinates, tileProgress, sceneFraming } from "../src/components/gallery-experience/timeline.mjs";
import { createKitchenScene } from "../src/components/gallery-experience/KitchenScene.js";
import { attachScrollTimeline } from "../src/components/gallery-experience/ScrollTimeline.js";

test("scroll scrub clamps, pauses and reverses without accumulated state", () => {
  assert.equal(scrollProgress(10, 5500, 1000), 0);
  assert.equal(scrollProgress(-2250, 5500, 1000), 0.5);
  assert.equal(scrollProgress(-2250, 5500, 1000), 0.5);
  assert.equal(scrollProgress(-900, 5500, 1000), 0.2);
  assert.equal(scrollProgress(-5000, 5500, 1000), 1);
  assert.equal(scrollProgress(0, 0, 0), 0);
});

test("projected surface corners and grout lines stay on the perspective plane", () => {
  const quad = [[360, 755], [1184, 755], [1536, 1024], [0, 1024]];
  for (const [index, uv] of [[0, [0, 0]], [1, [1, 0]], [2, [1, 1]], [3, [0, 1]]]) {
    const actual = planePoint(quad, ...uv);
    assert.ok(actual.every((n, axis) => Math.abs(n - quad[index][axis]) < 0.00001));
  }
  const a = planePoint(quad, 0.25, 0), b = planePoint(quad, 0.25, 1), p = planePoint(quad, 0.25, 0.5);
  const cross = (p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0]);
  assert.ok(Math.abs(cross) < 0.00001);
});

test("every tile settles by final reveal and reverses to the empty room", () => {
  for (let i = 0; i < 72; i++) {
    assert.equal(tileProgress(0.5, i, 72), 0);
    assert.equal(tileProgress(0.85, i, 72), 1);
    assert.ok(tileProgress(0.7, i, 72) >= tileProgress(0.6, i, 72));
    assert.equal(tileProgress(0, i, 72), 0);
  }
  assert.ok(tileProgress(0.6, 0, 72) > tileProgress(0.6, 71, 72));
});

test("fixed openings retain their coordinates when the scene is reframed", () => {
  const wall = [[0, 0], [360, 203], [360, 755], [0, 1024]];
  for (const uv of [[0.2, 0.1], [0.6, 0.7], [0, 0], [1, 1]]) {
    const recovered = planeCoordinates(wall, planePoint(wall, ...uv));
    assert.ok(recovered.every((value, axis) => Math.abs(value - uv[axis]) < 0.000001));
  }
});

test("portrait framing preserves proportions, covers the viewport and aligns surface geometry", () => {
  const floor = [[360, 755], [1184, 755], [1536, 1024], [0, 1024]];
  for (const [width, height] of [[320, 844], [375, 844], [390, 844], [430, 844], [768, 1024]]) {
    const { scaleX, scaleY, offsetX, offsetY } = sceneFraming(width, height);
    assert.equal(scaleX, scaleY, "architectural details must not stretch on either axis");
    assert.ok(offsetX <= 0 && offsetY <= 0);
    assert.ok(offsetX + 1536 * scaleX >= width && offsetY + 1024 * scaleY >= height);
    const transform = ([x, y]) => [x * scaleX + offsetX, y * scaleY + offsetY];
    assert.equal(transform([768, 512])[1], height / 2);
    assert.ok(Math.abs(transform([1188, 198])[0] - width * 0.64) < 1e-8, "back/right corner leaves a visible side wall without changing scale");
    for (const uv of [[0, 0], [0.25, 0.6], [0.7, 0.3], [1, 1]]) {
      const texturePoint = transform(planePoint(floor, ...uv));
      const geometryPoint = planePoint(floor.map(transform), ...uv);
      assert.ok(geometryPoint.every((value, axis) => Math.abs(value - texturePoint[axis]) < 1e-8));
    }
  }
});

test("approved landscape framing is unchanged at desktop widths", () => {
  for (const width of [1440, 1920]) {
    const height = 900;
    const frame = sceneFraming(width, height);
    assert.deepEqual(frame, { scaleX: width / 1536, scaleY: height / 1024, offsetX: 0, offsetY: 0 });
    assert.equal(360 * frame.scaleX, width * (360 / 1536));
    assert.equal(755 * frame.scaleY, height * (755 / 1024));
  }
});

test("texture baking covers the image in one unclipped draw, with no triangle seams", () => {
  const previous = { window: globalThis.window, document: globalThis.document };
  const baked = [];
  globalThis.window = { devicePixelRatio: 1 };
  globalThis.document = { createElement: () => {
    const calls = [];
    baked.push(calls);
    return { getContext: () => ({ drawImage: (...args) => calls.push(args) }) };
  } };
  try {
    const images = { initial: {}, prepared: {}, finished: {} };
    for (const [width, height] of [[390, 844], [1440, 900]]) {
      const canvas = { width: 0, height: 0, getContext: () => ({}), getBoundingClientRect: () => ({ width, height }) };
      const scene = createKitchenScene(canvas, images);
      scene.resize();
      for (const calls of baked.slice(-3)) {
        assert.equal(calls.length, 1);
        const [, x, y, w, h] = calls[0];
        assert.ok(x <= 0 && y <= 0 && x + w >= canvas.width && y + h >= canvas.height);
      }
      scene.dispose();
    }
  } finally { Object.assign(globalThis, previous); }
});

test("completed scene ends with the finished material, without restoring unfinished openings over it", () => {
  const previous = { window: globalThis.window, document: globalThis.document };
  const draws = [];
  const context = new Proxy({ globalAlpha: 1 }, {
    get: (target, key) => key === "drawImage"
      ? image => draws.push({ image, alpha: target.globalAlpha })
      : key in target ? target[key] : () => {},
  });
  globalThis.window = { devicePixelRatio: 1 };
  globalThis.document = { createElement: () => {
    const texture = {};
    texture.getContext = () => ({ drawImage: image => { texture.source = image; } });
    return texture;
  } };
  try {
    const images = { initial: {}, prepared: {}, finished: {} };
    const canvas = { getContext: () => context, getBoundingClientRect: () => ({ width: 1440, height: 900 }) };
    const scene = createKitchenScene(canvas, images);
    scene.resize();
    for (const progress of [0.9, 1, 0.95]) {
      scene.draw(progress);
      assert.equal(draws.at(-1).image.source, images.finished);
      assert.equal(draws.at(-1).alpha, 1);
    }
    scene.dispose();
  } finally { Object.assign(globalThis, previous); }
});

test("renderer stays finite at every requested width and releases its textures", () => {
  const previous = { window: globalThis.window, document: globalThis.document };
  const textures = [];
  const context = new Proxy({}, { get: (_, key) => {
    if (key === "drawImage") return () => {};
    return (...values) => values.forEach(value => { if (typeof value === "number") assert.ok(Number.isFinite(value), key); });
  }, set: () => true });
  globalThis.window = { devicePixelRatio: 3 };
  globalThis.document = { createElement: () => {
    const texture = { width: 0, height: 0, getContext: () => context };
    textures.push(texture);
    return texture;
  } };
  try {
    for (const width of [320, 375, 390, 430, 768, 1024, 1440, 1920]) {
      const canvas = { width: 0, height: 0, getContext: () => context, getBoundingClientRect: () => ({ width, height: width < 768 ? 844 : 900 }) };
      const scene = createKitchenScene(canvas, { initial: {}, prepared: {}, finished: {} });
      scene.resize();
      assert.ok(canvas.width * canvas.height <= 1803000, "bounded rendering resolution");
      for (const progress of [0, 0.2, 0.42, 0.67, 0.95, 0.67, 0.2, 0]) scene.draw(progress);
      scene.dispose();
      assert.equal(canvas.width, 0);
    }
    assert.ok(textures.every(texture => texture.width === 0 && texture.height === 0));
  } finally { Object.assign(globalThis, previous); }
});

test("timeline avoids idle redraws, reverses, recovers from render failure and cleans up", () => {
  const previous = { window: globalThis.window, ResizeObserver: globalThis.ResizeObserver, requestAnimationFrame: globalThis.requestAnimationFrame, cancelAnimationFrame: globalThis.cancelAnimationFrame };
  const events = new Map(), frames = new Map(), draws = [];
  let id = 0, top = 0, disconnected = false, failed = false;
  globalThis.window = { addEventListener: (name, fn) => events.set(name, fn), removeEventListener: name => events.delete(name) };
  globalThis.requestAnimationFrame = fn => { frames.set(++id, fn); return id; };
  globalThis.cancelAnimationFrame = key => frames.delete(key);
  globalThis.ResizeObserver = class { observe() {} disconnect() { disconnected = true; } };
  const flush = () => { const callbacks = [...frames.values()]; frames.clear(); callbacks.forEach(fn => fn()); };
  const root = { dataset: {}, querySelectorAll: () => [], querySelector: () => ({ style: {} }), getBoundingClientRect: () => ({ top, height: 5500 }) };
  const scene = { resize() {}, draw(progress) { draws.push(progress); } };
  try {
    const cleanup = attachScrollTimeline(root, { clientHeight: 1000 }, scene, [], () => { failed = true; });
    flush();
    events.get("scroll")(); flush();
    assert.deepEqual(draws, [0]);
    top = -2250; events.get("scroll")(); flush();
    top = -900; events.get("scroll")(); flush();
    assert.deepEqual(draws, [0, 0.5, 0.2]);
    scene.draw = () => { throw new Error("render failed"); };
    top = -1800; events.get("scroll")(); flush();
    assert.equal(failed, true);
    cleanup();
    assert.equal(events.size, 0);
    assert.equal(frames.size, 0);
    assert.equal(disconnected, true);
  } finally { Object.assign(globalThis, previous); }
});

test("timeline reveals its first frame and text together, respects restored scroll, and never reveals a failed frame", () => {
  const previous = { window: globalThis.window, ResizeObserver: globalThis.ResizeObserver, requestAnimationFrame: globalThis.requestAnimationFrame, cancelAnimationFrame: globalThis.cancelAnimationFrame };
  try {
    for (const initial of [0, 0.6, "failure"]) {
      const events = new Map(), frames = new Map(), draws = [], ready = [];
      let id = 0, progress = initial === "failure" ? 0 : initial, failed = false;
      globalThis.window = { addEventListener: (name, fn) => events.set(name, fn), removeEventListener: name => events.delete(name) };
      globalThis.requestAnimationFrame = fn => { frames.set(++id, fn); return id; };
      globalThis.cancelAnimationFrame = key => frames.delete(key);
      globalThis.ResizeObserver = class { observe() {} disconnect() {} };
      const flush = () => { const callbacks = [...frames.values()]; frames.clear(); callbacks.forEach(fn => fn()); };
      // Cached route DOM may retain the preceding visit's inline text styles.
      const texts = [{ style: { opacity: 1 } }, { style: { opacity: 1 } }];
      const indicator = { style: {} };
      const root = { dataset: {}, querySelectorAll: () => texts, querySelector: () => indicator, getBoundingClientRect: () => ({ top: -progress * 4500, height: 5500 }) };
      const scene = { resize() {}, draw(value) { if (initial === "failure") throw new Error("first frame failed"); draws.push(value); } };
      const detach = attachScrollTimeline(root, { clientHeight: 1000 }, scene, [{ start: 0, end: 0.5 }, { start: 0.5, end: 1 }], () => { failed = true; }, () => {
        ready.push({ draw: draws.at(-1), progress: Number(root.dataset.progress), texts: texts.map(text => text.style.opacity), indicator: indicator.style.opacity });
      });
      assert.equal(ready.length, 0, "the poster remains visible until initialization completes");
      flush();
      if (initial === "failure") {
        assert.equal(failed, true);
        assert.equal(ready.length, 0);
      } else {
        assert.deepEqual(ready, [{ draw: initial, progress: initial, texts: initial === 0 ? [0, 0] : [0, 1], indicator: initial === 0 ? 1 : 0 }]);
        progress = 0.025; events.get("scroll")(); flush();
        assert.ok(texts[0].style.opacity > 0 && texts[0].style.opacity < 1, "the first heading enters through the existing scroll fade");
        progress = 0; events.get("scroll")(); flush();
        assert.equal(draws.at(-1), 0);
        assert.equal(texts[0].style.opacity, 0);
        events.get("resize")(); flush();
        assert.equal(ready.length, 1, "resize and scrolling do not restart initialization");
      }
      detach();
      assert.equal(events.size, 0);
      assert.equal(frames.size, 0);
    }
  } finally { Object.assign(globalThis, previous); }
});

test("a hidden cached route waits for visible dimensions before initializing or redrawing", () => {
  const previous = { window: globalThis.window, ResizeObserver: globalThis.ResizeObserver, requestAnimationFrame: globalThis.requestAnimationFrame, cancelAnimationFrame: globalThis.cancelAnimationFrame };
  const events = new Map(), frames = new Map(), draws = [];
  let id = 0, resize, resized = 0, ready = 0, failed = false;
  globalThis.window = { addEventListener: (name, fn) => events.set(name, fn), removeEventListener: name => events.delete(name) };
  globalThis.requestAnimationFrame = fn => { frames.set(++id, fn); return id; };
  globalThis.cancelAnimationFrame = key => frames.delete(key);
  globalThis.ResizeObserver = class { constructor(fn) { resize = fn; } observe() {} disconnect() {} };
  const flush = () => { const callbacks = [...frames.values()]; frames.clear(); callbacks.forEach(fn => fn()); };
  const canvas = { clientWidth: 0, clientHeight: 0 };
  const root = { dataset: {}, querySelectorAll: () => [], querySelector: () => ({ style: {} }), getBoundingClientRect: () => ({ top: -990, height: 5500 }) };
  try {
    const detach = attachScrollTimeline(root, canvas, { resize() { resized++; }, draw(p) { draws.push(p); } }, [], () => { failed = true; }, () => { ready++; });
    flush();
    assert.equal(ready, 0);
    assert.equal(resized, 0);
    assert.equal(frames.size, 0, "no polling loop while hidden");
    canvas.clientWidth = 375; canvas.clientHeight = 1000; resize(); flush();
    assert.deepEqual(draws, [.22]);
    assert.equal(ready, 1);
    canvas.clientWidth = 0; resize(); flush();
    assert.equal(resized, 1);
    canvas.clientWidth = 375; resize(); flush();
    assert.deepEqual(draws, [.22, .22]);
    assert.equal(ready, 1);
    assert.equal(failed, false);
    detach();
  } finally { Object.assign(globalThis, previous); }
});
