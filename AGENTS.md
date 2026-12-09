# Repository Guidelines

## Project Overview

Dependency-free Discord-style static profile card with a Genshin Impact color palette. No build system, no package manager, no framework. Edit index.html, style.css, and JS files directly; serve over HTTP.

## Project Structure

```
index.html          Page structure + all profile content (avatar, banners, badges, roles, connections)
styles/style.css    All visual rules + CSS custom property design tokens
scripts/
  script.js         Lanyard WebSocket — live Discord status, display name, username, custom status
  music.js          Music player logic + songsList array
  sub.js            Clipboard copy, keyboard activation for [role="button"], lazy image loading
  holo.js           Holo B — pointer spotlight, rim, tile highlight/ripple
  holo-max.js       Holo C — optional canvas dust + tile tilt behind data-holo-c="max"
  message.js        Webhook messaging — DISABLED (not loaded, not wired)
public/             All static assets (badges/, status/, platforms/, icons/, musics/, and root files)
tests/              Node test-runner checks for Holo modules + static markup
```

## Script Loading Order (must not change)

```html
<script async src="./scripts/script.js"></script>   <!-- Lanyard WS, runs ASAP -->
<script defer src="./scripts/sub.js"></script>       <!-- UI helpers, runs after parse -->
<script src="./scripts/music.js"></script>           <!-- Music player, runs synchronously -->
<script defer src="./scripts/holo.js"></script>      <!-- Holo B, appended after music -->
<script defer src="./scripts/holo-max.js"></script>  <!-- Holo C flag, appended after music -->
```

`music.js` intentionally lacks async/defer — its `DOMContentLoaded` listener relies on elements being parsed. Do not reorder the first three scripts; Holo modules are appended and deferred so a Holo failure cannot block music. `message.js` is **not loaded**; never add it without a backend proxy for the webhook URL.

## Dev Commands

```bash
# Serve the repo root (browser APIs + relative assets require HTTP)
python -m http.server 8000
```

VS Code Live Server also works (configured on port **5501** in `.vscode/settings.json`). Before submitting: `git diff --check` for whitespace errors, `git status --short` to confirm only intended files.

## Lanyard WebSocket (script.js)

- Connects to `wss://api.lanyard.rest/socket`
- Auto-reconnects after **1 second** on close via `setTimeout(startWebSocket, 1000)`
- User ID is hardcoded at the top (`const userID = "..."`) — change this for a different Discord user
- Handles both `INIT_STATE` and `PRESENCE_UPDATE` events
- Streaming detection: checks for Twitch/YouTube streaming activity (type === 1 with URL)
- Custom status: reads activity type 4 (`CUSTOM`), falls back to first activity

## Music Player (music.js)

- `songsList` array at top of file — all paths relative (`./public/musics/...`)
- Preloads durations via temporary `Audio()` objects per song
- CSS animation `rotate` on `.music-cover.playing` for album cover spin
- Playlist popup rendered by JavaScript into `<aside id="music-playlist">`
- Repeat-one mode tracked by `isRepeatOne` flag (not a toggle-all-repeat)

## Holo Card (holo.js / holo-max.js)

- `.card-stage[data-holo]` wraps `.profile-card`; the profile card stays flat, while each Connection tile tilts locally via `holo-max.js`; `cardIn` stays on `.card-stage`
- `holo.js` exposes `HoloCard.init(root) -> { destroy }`; it guards on `(hover: hover) and (pointer: fine)` and only drives pointer lights/highlights, never the card transform
- Writes only `transform`/`opacity` + CSS custom properties in one rAF loop; never inherits tokens in the loop
- `data-holo-c="max"` enables `holo-max.js` (canvas dust + tile tilt); default `"off"` keeps C fully dormant
- No `backdrop-filter` for the hologram; additive foil/sheen/spot layers preserve contrast on the dark card

## message.js — DISABLED Feature

`message.js` exists but is **not included** in `index.html`. The `.chat-container` div has `hidden` attribute. If reactivating:
1. Never ship a webhook URL client-side on a public repo
2. Use a backend proxy — the current code is a placeholder only
3. The file contains `@` ping sanitization (`@` → `@.`) and a 5-second cooldown

## CSS Conventions

- Two-space indentation, kebab-case class names, descriptive custom properties
- Design tokens in `:root`: `--surface-*`, `--accent-*` (aqua), `--text-*`, `--status-*`, `--space-*`, `--radius-*`, `--holo-*`, `--card-bg-*`
- Status ring color is driven by CSS `:has()` matching the SVG filename in `#status-image` — **no JS**
- Google Fonts: Cormorant Garamond (display) + Onest (body) — loaded via `<link>` in `<head>`
- Font Awesome 5.7.0 for icons (via CDN)
- Three breakpoints: mobile (`<=640px`), tablet (`641-900px`), desktop (`>900px`)
- `prefers-reduced-motion` and `prefers-reduced-transparency` supported

## Coding Conventions

- **JavaScript**: tabs or 4 spaces by module, `camelCase` variables/functions
- **CSS**: 2-space indentation, `kebab-case` classes, prefer existing design tokens over literal colors
- Retain ARIA labels, keyboard behavior (Enter/Space on `[role="button"]`), reduced-motion, explicit image dimensions

## Sensitive Files (.gitignore)

The following are gitignored:
- `.vscode/settings.json` (contains Live Server port — safe to commit, but tracked per-user)
- `.well-known/`, `scripts/status-change.js`, `.env`

Never commit webhook URLs, tokens, or secrets. Keep them in `.env` or local-only files.

## Testing

Node test-runner checks (Node 18+) cover the Holo modules and static markup:

```bash
node --test tests/holo.test.cjs tests/holo-max.test.cjs tests/static.test.cjs
```

Manual verification checklist:
- Mobile (`<=640px`), tablet (`641-900px`), desktop widths
- Hover card corners + connection tiles; enable `data-holo-c="max"` and repeat
- `prefers-reduced-motion` leaves the profile card flat, hides continuous spotlight/canvas, and keeps Connection tile tilt pointer-driven
- Console output, Lanyard reconnect on disconnect, status updates, copy controls
- External links open correctly, keyboard activation works
- All music controls (play/pause, prev/next, seek, volume, repeat-one, playlist)
- Every changed asset path loads without 404

## Commit Style

Short imperative subjects — `Fix playlist selection state`, `Update banner image`. Keep unrelated changes in separate commits. For layout/style changes, include before/after screenshots in PRs.
