"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");
const HOLO = path.join(ROOT, "scripts", "holo.js");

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
    this.transform = "";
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
    for (const handler of this.listeners.get(type) || []) handler(event);
  }
  getBoundingClientRect() {
    return { ...this.rect };
  }
  matches(selector) {
    if (selector === ".platform") {
      return this.className.split(/\s+/).includes("platform");
    }
    if (selector.startsWith(".")) {
      return this.className.split(/\s+/).includes(selector.slice(1));
    }
    return false;
  }
  closest(selector) {
    let node = this;
    while (node) {
      if (node.matches(selector)) return node;
      node = node.parent;
    }
    return null;
  }
  querySelector(selector) {
    const classes = selector.startsWith(".")
      ? selector.slice(1).split(".")
      : [];
    for (const child of this.children) {
      if (classes.every((name) => child.classList.contains(name))) return child;
      const nested = child.querySelector(selector);
      if (nested) return nested;
    }
    return null;
  }
}

function createEnv(options = {}) {
  const root = new FakeElement("card-stage");
  root.rect = { left: 100, top: 50, width: 600, height: 800 };

  const card = new FakeElement("profile-card");
  const spot = new FakeElement("holo-spot");
  const sheen = new FakeElement("holo-sheen");
  const rim = new FakeElement("card-rim");
  root.appendChild(card);
  root.appendChild(spot);
  root.appendChild(sheen);
  root.appendChild(rim);

  const tile = new FakeElement("platform");
  tile.rect = { left: 120, top: 700, width: 260, height: 48 };
  root.appendChild(tile);

  const frames = new Map();
  let frameId = 0;
  const listeners = new Map();
  const sandbox = {
    console,
    Element: FakeElement,
    Math,
    document: {
      readyState: "loading",
      hidden: false,
      querySelector: (selector) => (selector === "[data-holo]" ? root : null),
      createElement: (tag) => new FakeElement(tag),
      addEventListener: (type, handler) => listeners.set(type, handler),
      removeEventListener: (type) => listeners.delete(type),
    },
    matchMedia: (query) => ({
      matches: options.matches && query in options.matches
        ? Boolean(options.matches[query])
        : query === "(hover: hover) and (pointer: fine)",
      addEventListener() {},
      removeEventListener() {},
    }),
    addEventListener: (type, handler) => listeners.set(type, handler),
    removeEventListener: (type) => listeners.delete(type),
    requestAnimationFrame(callback) {
      frameId += 1;
      frames.set(frameId, callback);
      return frameId;
    },
    cancelAnimationFrame(id) {
      frames.delete(id);
    },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  const code = fs.readFileSync(HOLO, "utf8");
  vm.runInNewContext(code, sandbox, { filename: HOLO });

  function flush(limit = 40) {
    for (let i = 0; i < limit && frames.size; i += 1) {
      const [id, callback] = frames.entries().next().value;
      frames.delete(id);
      callback(16 * i);
    }
  }

  return {
    root,
    card,
    spot,
    sheen,
    rim,
    tile,
    frames,
    flush,
    init: () => sandbox.window.HoloCard.init(root),
    HoloCard: sandbox.window.HoloCard,
  };
}

test("init adds the holo class and returns a destroy controller", () => {
  const env = createEnv();
  const controller = env.init();
  assert.equal(typeof controller.destroy, "function");
  assert.equal(env.root.classList.contains("is-holo"), true);
  controller.destroy();
});

test("missing layers return a no-op controller without throwing", () => {
  const env = createEnv();
  env.root.children = [];
  const controller = env.HoloCard.init(env.root);
  assert.equal(typeof controller.destroy, "function");
  controller.destroy();
});

test("reduced motion keeps pointer lights without tilting the card", () => {
  const env = createEnv({
    matches: { "(prefers-reduced-motion: reduce)": true },
  });
  const controller = env.init();
  assert.equal(env.root.classList.contains("is-holo"), true);

  env.root.emit("pointerenter", { clientX: 700, clientY: 850 });
  env.root.emit("pointermove", {
    clientX: 700,
    clientY: 850,
    target: env.card,
  });
  env.flush(60);
  assert.equal(env.card.style.transform, "");
  assert.notEqual(env.spot.style.getPropertyValue("--spot-x"), "");
  assert.notEqual(env.rim.style.getPropertyValue("--rim-x"), "");
  controller.destroy();
});

test("coarse pointer never initializes the pointer engine", () => {
  const env = createEnv({
    matches: { "(hover: hover) and (pointer: fine)": false },
  });
  const controller = env.init();
  assert.equal(env.root.classList.contains("is-holo"), false);
  controller.destroy();
});

test("pointer movement moves the spotlight without tilting the card", () => {
  const env = createEnv();
  const controller = env.init();
  env.root.emit("pointerenter", { clientX: 700, clientY: 850 });
  env.root.emit("pointermove", {
    clientX: 700,
    clientY: 850,
    target: env.card,
  });
  env.flush(60);

  assert.equal(env.card.style.transform, "");
  assert.notEqual(env.spot.style.getPropertyValue("--spot-x"), "");
  assert.notEqual(env.spot.style.getPropertyValue("--spot-y"), "");
  assert.notEqual(env.sheen.style.getPropertyValue("--sheen-x"), "");
  assert.notEqual(env.rim.style.getPropertyValue("--rim-x"), "");
  controller.destroy();
});

test("pointer movement lights the tile under the pointer", () => {
  const env = createEnv();
  const controller = env.init();
  env.root.emit("pointerenter", { clientX: 130, clientY: 710 });
  env.root.emit("pointermove", {
    clientX: 130,
    clientY: 710,
    target: env.tile,
  });
  env.flush(20);

  assert.equal(env.tile.style.getPropertyValue("--tile-lit"), "1");
  assert.match(env.tile.style.getPropertyValue("--lx"), /px$/);
  assert.match(env.tile.style.getPropertyValue("--ly"), /px$/);
  controller.destroy();
});

test("pointer down on a tile appends a ripple at the click point", () => {
  const env = createEnv();
  const controller = env.init();
  env.root.emit("pointerdown", {
    button: 0,
    clientX: 150,
    clientY: 720,
    target: env.tile,
  });

  const ripple = env.tile.children.find((child) =>
    child.classList.contains("tile-ripple"),
  );
  assert.ok(ripple, "expected a .tile-ripple child");
  assert.equal(ripple.style.getPropertyValue("--rx"), "30px");
  assert.equal(ripple.style.getPropertyValue("--ry"), "20px");
  controller.destroy();
});

test("destroy removes the holo class, resets the transform, and stops frames", () => {
  const env = createEnv();
  const controller = env.init();
  env.root.emit("pointerenter", { clientX: 700, clientY: 850 });
  env.root.emit("pointermove", {
    clientX: 700,
    clientY: 850,
    target: env.card,
  });
  env.flush(5);
  controller.destroy();

  assert.equal(env.root.classList.contains("is-holo"), false);
  assert.equal(env.card.style.transform, "");
  assert.equal(env.frames.size, 0);
});
