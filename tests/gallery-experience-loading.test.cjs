const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { transform, loadBindings } = require("next/dist/build/swc");

async function mount({ reduced = false, canvasSupported = true, pool = false, portrait = true } = {}) {
  await loadBindings();
  const filename = "src/components/gallery-experience/GalleryExperience.js";
  const { code } = await transform(fs.readFileSync(path.join(__dirname, "..", filename), "utf8"), {
    filename, jsc: { parser: { syntax: "ecmascript", jsx: true }, transform: { react: { runtime: "automatic" } }, target: "es2022" }, module: { type: "commonjs" },
  });
  const root = { dataset: {} }, requests = [], loadingStates = [], listeners = new Map();
  const surface = { getContext: () => canvasSupported ? {} : null };
  const orientation = { matches: portrait, addEventListener: (name, fn) => listeners.set('orientation', fn), removeEventListener: () => listeners.delete('orientation') };
  const layouts = [];
  let ref = 0, layoutEffect, passiveEffect, ready, scenes = 0, disposals = 0, detachments = 0;
  const dependencies = {
    react: {
      useRef: () => ({ current: ref++ ? surface : root }),
      useLayoutEffect: fn => { layoutEffect = fn; },
      useEffect: fn => { passiveEffect = fn; },
    },
    "next/link": "a", "next/image": "img", "./gallery-experience.css": {},
    "./KitchenScene": { createKitchenScene() {} },
    "./StoneScene": { createStoneScene() {} },
    "./LivingRoomScene": { createLivingRoomScene() {} },
    "./StairsAndTerraceScene": { createStairsAndTerraceScene() {} },
    "./PoolScene": { createPoolScene(_canvas, _images, layout) { scenes++; layouts.push(layout); return { dispose() { disposals++; } }; } },
    "./BathroomScene": { createBathroomScene() { scenes++; return { dispose() { disposals++; } }; } },
    "./ScrollTimeline": { attachScrollTimeline(_root, _surface, _scene, _stages, _failure, onReady) {
      ready = onReady;
      return () => { detachments++; };
    } },
  };
  const exports = {};
  vm.runInNewContext(code, { exports, require: id => Object.hasOwn(dependencies, id) ? dependencies[id] : require(id), window: {
    ResizeObserver: class {},
    matchMedia: query => query.includes('aspect-ratio') ? orientation : ({ matches: reduced, addEventListener: (name, fn) => listeners.set(name, fn), removeEventListener: name => listeners.delete(name) }),
    Image: class { constructor() { requests.push(this); } set src(value) { this.url = value; loadingStates.push(root.dataset.enhanced); } },
  } });
  const assets = { initial: "initial", prepared: "prepared", waterproofed: "waterproofed", finished: "finished", lit: "lit" };
  exports.default({ config: { id: pool ? "pools" : "bathroom", reserveScrollLayout: true, assets, mobileAssets: pool ? Object.fromEntries(Object.entries(assets).map(([k,v])=>[k,'mobile/'+v])) : undefined, stages: [], fallbackStages: [] } });
  layoutEffect?.();
  assert.equal(root.dataset.enhanced, reduced || !canvasSupported ? undefined : "pending", "reserve before passive asset loading");
  const unmount = passiveEffect();
  return { root, requests, loadingStates, unmount, listeners, orientation, layouts, get ready() { return ready; }, get scenes() { return scenes; }, get disposals() { return disposals; }, get detachments() { return detachments; } };
}

const settled = () => new Promise(resolve => setImmediate(resolve));

test("pool orientation loads only the selected plates and ignores stale download failures", async () => {
  const app = await mount({pool:true});
  assert.ok(app.requests.every(image=>image.url.startsWith('mobile/')));
  app.orientation.matches = false; app.listeners.get('orientation')();
  assert.equal(app.requests.length,10);
  app.requests.slice(5).forEach(image=>image.onload()); await settled(); app.ready();
  app.requests[0].onerror(new Error('obsolete portrait request')); await settled();
  assert.equal(app.root.dataset.enhanced,'true');
  assert.deepEqual(app.layouts,['landscape']);
  app.orientation.matches = true; app.listeners.get('orientation')();
  assert.equal(app.disposals,1); assert.equal(app.root.dataset.enhanced,'pending');
  app.requests.slice(10).forEach(image=>image.onload()); await settled(); app.ready();
  assert.deepEqual(app.layouts,['landscape','portrait']);
  app.unmount(); assert.equal(app.disposals,2); assert.equal(app.listeners.size,0);
});

test("layout is reserved before any image download; canvas readiness waits for all five plates", async () => {
  const app = await mount();
  assert.equal(app.root.dataset.enhanced, "pending", "must be reserved during layout, before first paint/history restoration");
  assert.deepEqual(app.loadingStates, Array(5).fill("pending"));
  app.requests.slice(0, 4).forEach(image => image.onload());
  await settled();
  assert.equal(app.scenes, 0);
  app.requests[4].onload(); await settled();
  assert.equal(app.scenes, 1);
  assert.equal(app.root.dataset.enhanced, "pending", "downloads alone must not reveal text or a blank canvas");
  app.ready();
  assert.equal(app.root.dataset.enhanced, "true");
  app.unmount();
  assert.equal(app.disposals, 1); assert.equal(app.detachments, 1); assert.equal(app.listeners.size, 0);
});

test("failed images, reduced motion and unsupported canvas retain normal-flow gallery access", async () => {
  const failed = await mount();
  failed.requests[2].onerror(new Error("download failed")); await settled();
  assert.equal(failed.root.dataset.enhanced, undefined);
  assert.equal(failed.scenes, 0);
  failed.unmount();
  for (const options of [{ reduced: true }, { canvasSupported: false }]) {
    const app = await mount(options);
    assert.equal(app.root.dataset.enhanced, undefined);
    assert.equal(app.requests.length, 0);
    app.unmount();
  }
});

test("leaving during asset loading does not attach a stale scene on completion", async () => {
  const app = await mount();
  app.unmount(); app.requests.forEach(image => image.onload()); await settled();
  assert.equal(app.scenes, 0);
  assert.equal(app.listeners.size, 0);
});
