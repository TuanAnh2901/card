"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");
const HOLO_MAX = path.join(ROOT, "scripts", "holo-max.js");

class FakeClassList {
  constructor(element) {
    this.element = element;
  }
  add(...names) {
    const set = new Set(this.element.className.split(/\s+/).filter(Boolean));
    names.forEach((name) => set.add(name));
    this.element.className = [...set].join(" ");
  }
  remove(...names) {
    const set = new Set(this.element.className.split(/\s+/).filter(Boolean));
    names.forEach((name) => set.delete(name));
    this.element.className = [...set].join(" ");
  }
  contains(name) {
    return this.element.className.split(/\s+/).includes(name);
  }
}

class FakeStyle {
  constructor() {
    this.values = new Map();
  }
  setProperty(name, value) {
    this.values.set(name, String(value));
  }
  removeProperty(name) {
    this.values.delete(name);
  }
  getPropertyValue(name) {
    return this.values.get(name) || "";
  }
}

class FakeElement {
  constructor(className = "") {
    this.className = className;
    this.dataset = {};
    this.classList = new FakeClassList(this);
    this.style = new FakeStyle();
    this.children = [];
    this.parent = null;
    this.listeners = new Map();
    this.rect = { left: 0, top: 0, width: 0, height: 0 };
  }
  appendChild(child) {
    child.parent = this;
    this.children.push(child);
    return child;
  }
  addEventListener(type, handler) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(handler);
  }
  removeEventListener(type, handler) {
    this.listeners.get(type)?.delete(handler);
  }
  emit(type, event = {}) {
    for (const handler of this.listeners.get(type) || []) {
      handler({ ...event, currentTarget: this });
    }
  }
  getBoundingClientRect() {
    return { ...this.rect };
  }
  matches(selector) {
    if (selector.startsWith(".")) {
      return this.className.split(/\s+/).includes(selector.slice(1));
    }
    return false;
  }
  querySelector(selector) {
    for (const child of this.children) {
      if (child.matches(selector)) return child;
      const nested = child.querySelector(selector);
      if (nested) return nested;
    }
    return null;
  }
  querySelectorAll(selector) {
    const found = [];
    for (const child of this.children) {
      if (child.matches(selector)) found.push(child);
      found.push(...child.querySelectorAll(selector));
    }
    return found;
  }
}

function createEnv(options = {}) {
  const root = new FakeElement("card-stage");
  root.dataset.holoC = options.flag || "off";
  root.rect = { left: 0, top: 0, width: 600, height: 800 };

  const card = new FakeElement("profile-card");
  const canvas = new FakeElement("holo-canvas");
  canvas.rect = { left: 0, top: 0, width: 600, height: 800 };
  const calls = { arc: 0, clearRect: 0, setTransform: [] };
  canvas.getContext = () => ({
    globalCompositeOperation: "source-over",
    fillStyle: "",
    clearRect() {
      calls.clearRect += 1;
    },
    setTransform(...args) {
      calls.setTransform.push(args);
    },
    beginPath() {},
    arc() {
      calls.arc += 1;
    },
    fill() {},
  });

  const tile = new FakeElement("platform");
  tile.rect = { left: 0, top: 0, width: 200, height: 40 };

  root.appendChild(card);
  root.appendChild(canvas);
  root.appendChild(tile);

  const frames = new Map();
  let frameId = 0;
  const documentListeners = new Map();

  const sandbox = {
    console,
    Array,
    Math,
    document: {
      readyState: "loading",
      hidden: false,
      querySelector: (selector) => (selector === "[data-holo]" ? root : null),
      addEventListener: (type, handler) => documentListeners.set(type, handler),
      removeEventListener: (type) => documentListeners.delete(type),
    },
    matchMedia: (query) => ({
      matches:
        options.matches && query in options.matches
          ? Boolean(options.matches[query])
          : query === "(hover: hover) and (pointer: fine)",
      addEventListener() {},
      removeEventListener() {},
    }),
    requestAnimationFrame(callback) {
      frameId += 1;
      frames.set(frameId, callback);
      return frameId;
    },
    cancelAnimationFrame(id) {
      frames.delete(id);
    },
    addEventListener() {},
    removeEventListener() {},
    devicePixelRatio: 2,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  const code = fs.readFileSync(HOLO_MAX, "utf8");
  vm.runInNewContext(code, sandbox, { filename: HOLO_MAX });

  function flush(limit = 10) {
    for (let i = 0; i < limit && frames.size; i += 1) {
      const [id, callback] = frames.entries().next().value;
      frames.delete(id);
      callback(16 * (i + 1));
    }
  }

  return {
    root,
    canvas,
    tile,
    calls,
    frames,
    flush,
    init: () => sandbox.window.HoloMax.init(root),
  };
}

test("max mode stays dormant while the flag is off", () => {
  const env = createEnv({ flag: "off" });
  const controller = env.init();
  assert.equal(env.root.classList.contains("is-max"), false);
  assert.equal(env.frames.size, 0);
  controller.destroy();
});

test("max mode sizes the canvas and starts one particle loop", () => {
  const env = createEnv({ flag: "max" });
  const controller = env.init();
  assert.equal(env.root.classList.contains("is-max"), true);
  assert.equal(env.canvas.width, 1200);
  assert.equal(env.canvas.height, 1600);
  assert.deepEqual(env.calls.setTransform[0], [2, 0, 0, 2, 0, 0]);
  assert.equal(env.frames.size, 1);
  controller.destroy();
});

test("max particles paint and destroy stops the loop", () => {
  const env = createEnv({ flag: "max" });
  const controller = env.init();
  env.flush(1);
  assert.equal(env.calls.clearRect, 1);
  assert.equal(env.calls.arc, 24);

  controller.destroy();
  assert.equal(env.root.classList.contains("is-max"), false);
  assert.equal(env.frames.size, 0);
});

test("max tile tilt follows the pointer and resets on leave", () => {
  const env = createEnv({ flag: "max" });
  const controller = env.init();
  env.tile.emit("pointermove", { clientX: 200, clientY: 40 });
  assert.equal(env.tile.style.getPropertyValue("--tile-rx"), "-8.00deg");
  assert.equal(env.tile.style.getPropertyValue("--tile-ry"), "8.00deg");

  env.tile.emit("pointerleave");
  assert.equal(env.tile.style.getPropertyValue("--tile-rx"), "");
  controller.destroy();
});

test("max mode keeps tile tilt but skips particles under reduced motion", () => {
  const env = createEnv({
    flag: "max",
    matches: { "(prefers-reduced-motion: reduce)": true },
  });
  const controller = env.init();
  assert.equal(env.root.classList.contains("is-max"), true);
  assert.equal(env.frames.size, 0);

  env.tile.emit("pointermove", { clientX: 160, clientY: 10 });
  assert.equal(env.tile.style.getPropertyValue("--tile-rx"), "4.00deg");
  assert.equal(env.tile.style.getPropertyValue("--tile-ry"), "4.80deg");
  controller.destroy();
});
