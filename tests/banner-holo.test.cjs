"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");
const MODULE = path.join(ROOT, "scripts", "banner-holo.js");

function loadModule() {
  const sandbox = {
    console,
    Math,
    Float32Array,
    Uint16Array,
    Object,
    document: {
      readyState: "complete",
      querySelector: () => null,
      addEventListener() {},
      removeEventListener() {},
    },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(fs.readFileSync(MODULE, "utf8"), sandbox, {
    filename: MODULE,
  });
  return sandbox.window.BannerHolo;
}

test("pointerToPlane maps the banner corners and clamps overshoot", () => {
  const api = loadModule();
  const rect = { left: 100, top: 50, width: 600, height: 200 };

  assert.deepEqual(
    { ...api.pointerToPlane(rect, 100, 50) },
    { nx: 0, ny: 0 },
  );
  assert.deepEqual(
    { ...api.pointerToPlane(rect, 700, 250) },
    { nx: 1, ny: 1 },
  );
  assert.deepEqual(
    { ...api.pointerToPlane(rect, 400, 150) },
    { nx: 0.5, ny: 0.5 },
  );
  assert.deepEqual(
    { ...api.pointerToPlane(rect, -100, 900) },
    { nx: 0, ny: 1 },
  );
});

test("heightAt presses under the pointer and lifts the opposite corner", () => {
  const api = loadModule();
  const aspect = 3;
  const atPointer = api.heightAt(3, 1, 3, 1, 1, aspect);
  const opposite = api.heightAt(-3, -1, 3, 1, 1, aspect);

  assert.ok(atPointer < -0.18, "pointer corner should be depressed");
  assert.ok(opposite > 0.08, "opposite corner should lift");
  assert.ok(opposite > atPointer, "opposite corner must sit above pointer");
});

test("heightAt relaxes to flat when press reaches zero", () => {
  const api = loadModule();
  assert.ok(Math.abs(api.heightAt(2.4, 0.7, 2.4, 0.7, 0, 3)) < 1e-12);
  assert.ok(Math.abs(api.heightAt(-1.2, -0.7, 2.4, 0.7, 0, 3)) < 1e-12);
});

test("heightAt keeps the dent local instead of tilting the whole plane", () => {
  const api = loadModule();
  const aspect = 3;
  const near = api.heightAt(2.9, 0.95, 3, 1, 1, aspect);
  const far = api.heightAt(-3, -1, 3, 1, 1, aspect);

  assert.ok(near < -0.15, "near the pointer stays pressed");
  assert.ok(far > 0, "far corner lifts above the neutral plane");
});
