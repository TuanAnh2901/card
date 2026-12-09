"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..");
const HTML = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const CSS = fs.readFileSync(path.join(ROOT, "styles", "style.css"), "utf8");

test("markup exposes the card stage, holo layers, and tile accents", () => {
  assert.match(HTML, /class="card-stage"\s+data-holo/);
  assert.match(HTML, /class="card-media"/);
  assert.match(HTML, /class="card-scrim"/);
  assert.match(HTML, /class="card-rim"/);
  assert.match(HTML, /class="holo-foil"/);
  assert.match(HTML, /class="holo-sheen"/);
  assert.match(HTML, /class="holo-spot"/);
  assert.match(HTML, /data-accent="steam"/);
  assert.match(HTML, /data-accent="tiktok"/);
  assert.match(HTML, /data-accent="github"/);
  assert.match(HTML, /data-holo-c="(off|max)"/);
  assert.match(HTML, /class="holo-canvas"/);
  assert.match(HTML, /<script defer src="\.\/scripts\/holo\.js\?v=\d+"><\/script>/);
  assert.match(HTML, /<script defer src="\.\/scripts\/banner-holo\.js"><\/script>/);
  assert.match(HTML, /<script defer src="\.\/scripts\/holo-max\.js\?v=\d+"><\/script>/);
});

test("css defines the holo tokens, layers, tile fx, and safety overrides", () => {
  assert.match(CSS, /--holo-max:\s*1/);
  assert.match(CSS, /--card-bg-image:\s*url\("\.\.\/public\/bg\.webp"\)/);
  assert.match(CSS, /\.card-stage\s*\{/);
  assert.doesNotMatch(CSS, /\.card-stage\s*\{[^}]*perspective/s);
  assert.doesNotMatch(CSS, /\.profile-card\s*\{[^}]*transform\s*:/s);
  assert.match(CSS, /\.platform\s*\{[^}]*transform:\s*perspective\(700px\)/s);
  assert.match(CSS, /\.card-media\s*\{/);
  assert.match(CSS, /\.card-scrim\s*\{/);
  assert.match(CSS, /\.card-rim\s*\{/);
  assert.match(CSS, /\.holo-foil\s*\{/);
  assert.match(CSS, /\.holo-sheen\s*\{/);
  assert.match(CSS, /\.holo-spot\s*\{/);
  assert.match(CSS, /\.tile-ripple\s*\{/);
  assert.match(CSS, /\.holo-canvas\s*\{/);
  assert.match(CSS, /\.banner-canvas\s*\{/);
  assert.match(CSS, /\.banner\.is-banner-holo\s*>\s*img\s*\{/);
  assert.match(CSS, /data-holo-c="max"/);
  assert.match(CSS, /--tile-rx/);
  assert.match(CSS, /--tile-sheen/);
  assert.match(CSS, /--tile-wash/);
  assert.match(CSS, /@keyframes tileRipple/);
  assert.match(CSS, /@keyframes tileSheen/);
  assert.match(CSS, /@keyframes tileWash/);
  assert.match(CSS, /@keyframes tileBorderSpin/);
  assert.match(CSS, /@property --tile-angle/);
  assert.match(CSS, /animation:\s*tileWash/);
  assert.match(CSS, /animation:\s*tileSheen/);
  assert.match(CSS, /animation:\s*tileBorderSpin/);
  assert.match(CSS, /\.platform\[data-accent="steam"\]/);
  assert.match(CSS, /prefers-reduced-motion:\s*reduce/);
  assert.match(CSS, /prefers-reduced-transparency:\s*reduce/);
  assert.doesNotMatch(CSS, /\.holo-(foil|sheen|spot)\s*\{[^}]*backdrop-filter/s);
});

test("holo.js passes node syntax checking", () => {
  assert.doesNotThrow(() => {
    execFileSync(process.execPath, ["--check", path.join(ROOT, "scripts", "holo.js")], {
      stdio: "pipe",
    });
  });
});

test("holo-max.js passes node syntax checking", () => {
  assert.doesNotThrow(() => {
    execFileSync(process.execPath, ["--check", path.join(ROOT, "scripts", "holo-max.js")], {
      stdio: "pipe",
    });
  });
});

test("banner-holo.js passes node syntax checking", () => {
  assert.doesNotThrow(() => {
    execFileSync(process.execPath, ["--check", path.join(ROOT, "scripts", "banner-holo.js")], {
      stdio: "pipe",
    });
  });
});
