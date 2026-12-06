# Hologram Profile Card — Kế hoạch triển khai chi tiết

> **For agentic workers:** REQUIRED SUB-SKILL: dùng `subagent-driven-development`
> hoặc `executing-plans` để làm từng task. Mỗi task có checkbox `- [ ]`.

**Goal:** Nâng cấp card Discord tĩnh thành một surface holographic có tilt theo
con trỏ, spotlight/foil/sheen, viền sáng theo pointer, connection tile tương tác,
và lớp ảnh nền riêng — vẫn dependency-free, không build step.

**Architecture:** HTML/CSS/JS thuần trên GitHub Pages. Một wrapper
`.card-stage` mới sở hữu perspective + entry animation; `.profile-card` chỉ còn
nhiệm vụ tilt và clip. Toàn bộ hiệu ứng động đi qua một module duy nhất
`scripts/holo.js`, expose interface nhỏ `HoloCard.init(root) -> { destroy }`.
Module đọc trạng thái qua `data-holo` và `data-accent`, ghi trực tiếp
`transform`/CSS variable lên đúng phần tử tiêu thụ — không ghi biến kế thừa
trên container lớn mỗi frame.

**Tech Stack:** HTML5, CSS custom properties, vanilla ES2019, `requestAnimationFrame`,
`matchMedia`, `ResizeObserver`/`IntersectionObserver` không bắt buộc.

**Spec:** `docs/superpowers/specs/2026-12-06-hologram-profile-card-design.md`

**Skill inputs đã dùng:**

- `ui-skills-root` → chọn 3 skill hẹp:
  - `mengto/gradient-border-flashlight`: một pointer là nguồn sáng chung; viền
    gần pointer sáng lên bằng radial gradient + mask 1px; không chạy beam liên tục.
  - `emilkowalski/animation-performance`: chỉ animate `transform`/`opacity`;
    không `transition: all`; một rAF; `will-change` chỉ trong lúc hover; không
    animate `blur()`; tránh biến CSS kế thừa trong vòng lặp frame.
  - `raphaelsalaja/viewports`: render đủ 320/375/768/1024/1440/2560, 812×375,
    400% zoom, 200% text; không chỉ suy luận từ media query.
- `codebase-design`: `holo.js` là module sâu — interface `init/destroy`, toàn bộ
  pointer engine, lerp, tile lighting, ripple, cleanup nằm sau seam; test qua
  hành vi DOM/`destroy`, không cần gọi hàm nội bộ.
- `ui-ux-pro-max` (data tại `E:\PikPak Downloads\PVZRHCustomization\.shared\ui-ux-pro-max`):
  - Aurora UI: gradient lớn, iridescent, animation tinh tế 8–12s; tốt cho
    portfolio/creative; cảnh báo text contrast.
  - Glassmorphism: **không** dùng cho nền tối ít cấu trúc/contrast thấp — đúng
    lý do không dùng `backdrop-filter`; chỉ dùng lớp sáng additive.
  - Dimensional Layering: card nổi, `translateZ`, elevation; tốt cho card layout.
  - UX guidelines: micro-interaction 150–300ms; tôn trọng reduced motion;
    không phụ thuộc hover cho hành động chính; touch target ≥ 44×44px; contrast
    tối thiểu 4.5:1.

---

## 1. File structure

| File | Action | Responsibility |
|---|---|---|
| `index.html` | Modify | Thêm `.card-stage`, `.card-media`, `.card-scrim`, `.card-rim`, 3 lớp holo; `data-accent` cho 3 tile; thêm script `holo.js`. |
| `styles/style.css` | Modify | Token mới, layer stack, tilt, holo, tile flashlight/rim/ripple, responsive + reduced-motion/transparency. |
| `scripts/holo.js` | Create | Pointer engine, tilt lerp, spotlight, sheen, rim, tile lighting, ripple, cleanup. |
| `README.md` | Modify | Ghi nhận feature mới + file `holo.js`. |
| `DOCUMENTATION.md` | Modify | Bảng token holo/background + cách chỉnh cường độ. |
| `docs/superpowers/specs/2026-12-06-hologram-profile-card-design.md` | Existing | Spec nguồn. |
| `docs/superpowers/plans/2026-12-06-hologram-profile-card.md` | This file | Kế hoạch. |

Không đổi: `scripts/script.js`, `scripts/music.js`, `scripts/sub.js`,
`scripts/message.js`, mọi asset trong `public/`.

---

## 2. Layer map (chốt trước khi sửa)

```
.page
└── .card-stage                 perspective: 1100px; cardIn animation
    └── .profile-card           tilt transform; overflow: hidden; transparent bg
        ├── .card-media    z0   bg.webp, opacity .22, blur 2px, scale 1.06
        ├── .card-scrim    z1   gradient tối giữ contrast
        ├── .card-rim      z5   radial gradient + mask 1px (pointer-driven)
        ├── .banner        z2   ảnh banner đục + shade + aura
        ├── .identity      z4   avatar/badges nổi trên banner
        └── .card          z3   trong suốt, chứa nội dung
            ├── .holo-foil  z0  conic iridescent tĩnh
            ├── .holo-sheen z0  vệt sáng dịch theo pointer
            ├── .holo-spot  z0  spotlight 760px dịch theo pointer
            └── nội dung    z1  header, body, music
```

**Quy tắc:** mọi lớp trang trí có `aria-hidden="true"` + `pointer-events:none`.
Chữ luôn nằm trên holo. Không dùng `backdrop-filter` cho holo.

---

## 3. Task 0 — Baseline, backup, server

**Files:** none (chỉ đọc).

- [ ] **Step 1: Xác nhận worktree sạch và lưu baseline**

```bash
cd D:\VSCode\card
git status --short
git diff > docs/superpowers/plans/2026-12-06-baseline.patch
```

Nếu `git status` có thay đổi không liên quan, dừng và hỏi trước khi tiếp tục.

- [ ] **Step 2: Chạy static server**

Máy này không có Python. Dùng Node:

```bash
npx --yes serve -l 8123 .
```

Mở `http://localhost:8123/`.

- [ ] **Step 3: Chụp baseline 3 width**

Dùng browser tool/Playwright, chụp full-page tại `1280×800`, `768×1024`,
`390×844`. Lưu vào `C:\Users\VTA\AppData\Local\Temp\opencode\holo-baseline-*.png`.

- [ ] **Step 4: Ghi lại baseline console**

Console phải sạch (Lanyard 404 là network, không phải exception; script có guard).
Nếu có error khác, ghi lại để so sánh sau.

---

## 4. Task 1 — Markup: stage, background layers, holo layers, accents

**Files:**
- Modify: `index.html:39` (mở `.card-stage` + thêm layer)
- Modify: `index.html:49` (đóng banner — không đổi)
- Modify: `index.html:52` (identity — không đổi nội dung)
- Modify: `index.html:107` (thêm holo layers đầu `.card`)
- Modify: `index.html:173`, `index.html:195`, `index.html:218` (thêm `data-accent`)
- Modify: `index.html:298-300` (thêm script)

- [ ] **Step 1: Bọc card bằng `.card-stage`**

Trước:

```html
<article class="profile-card" aria-labelledby="display-name-heading">
```

Sau:

```html
<div class="card-stage" data-holo>
  <article class="profile-card" aria-labelledby="display-name-heading">
```

Đóng thêm `</div>` ngay sau `</article>` (trước `</main>`):

```html
  </article>
</div>
```

Giữ nguyên toàn bộ indent bên trong; chỉ thêm 2 dòng bao ngoài. Không đổi
`aria-labelledby`, không đổi thứ tự banner/identity/card.

- [ ] **Step 2: Thêm background + rim layers ngay sau `.profile-card` mở**

```html
<div class="card-media" aria-hidden="true"></div>
<div class="card-scrim" aria-hidden="true"></div>
<div class="card-rim" aria-hidden="true"></div>
```

Ba layer này đứng trước `.banner`, nằm trong `.profile-card`.

- [ ] **Step 3: Thêm holo layers đầu `.card`**

```html
<section class="card box-color">
  <div class="holo-foil" aria-hidden="true"></div>
  <div class="holo-sheen" aria-hidden="true"></div>
  <div class="holo-spot" aria-hidden="true"></div>
  <header class="name-area">
```

Không đổi class `.card box-color`; không đổi cấu trúc nội dung.

- [ ] **Step 4: Gắn `data-accent` cho từng tile**

Ba tile, thêm attribute ngay sau `class="platform"`:

```html
<a class="platform" data-accent="steam" href="...">
<a class="platform" data-accent="tiktok" href="...">
<a class="platform" data-accent="github" href="...">
```

Không đổi `href`, `target`, `rel`, text hay icon.

- [ ] **Step 5: Thêm script `holo.js` sau `music.js`**

Giữ nguyên 3 tag cũ, thêm cuối:

```html
<script async src="./scripts/script.js"></script>
<script defer src="./scripts/sub.js"></script>
<script src="./scripts/music.js"></script>
<script defer src="./scripts/holo.js"></script>
```

Thứ tự 3 tag cũ không đổi. `holo.js` defer, chạy sau parse, không phụ thuộc
`music.js`.

- [ ] **Step 6: Kiểm tra markup**

```bash
npx --yes html-validate index.html
```

Nếu không có `html-validate`, mở DevTools → Elements, xác nhận:
`.page > .card-stage > .profile-card > (.card-media, .card-scrim, .card-rim,
.banner, .identity, .card)` và `.card` có 3 holo layer đầu tiên.

---

## 5. Task 2 — Design tokens

**Files:**
- Modify: `styles/style.css:5-93` (thêm block sau `--dur-slow`)

- [ ] **Step 1: Thêm token holo + background**

```css
  /* --- Hologram (single intensity switch) --- */
  --holo-max: 1;
  --holo-foil-opacity: calc(0.18 * var(--holo-max));
  --holo-sheen-opacity: calc(0.5 * var(--holo-max));
  --holo-spot-opacity: calc(0.75 * var(--holo-max));
  --holo-tilt: 1.7deg;

  /* --- Card-local background image --- */
  --card-bg-image: url("../public/bg.webp");
  --card-bg-opacity: 0.22;
  --card-bg-blur: 2px;
  --card-bg-scale: 1.06;

  /* --- Connection tile accent (overridden per data-accent) --- */
  --tile-accent: var(--accent-400);
  --tile-glow: rgba(76, 202, 193, 0.22);
```

`--holo-max` là công tắc duy nhất: `0` tắt holo, `0.5` nhẹ, `1` mặc định.
Không cần sửa từng gradient.

---

## 6. Task 3 — Card surface, tilt, background, holo CSS

**Files:**
- Modify: `styles/style.css:200-211` (`.profile-card`)
- Add: block mới ngay sau `.profile-card`
- Modify: `styles/style.css:456-463` (`.card`)

- [ ] **Step 1: Thay `.profile-card` — bỏ width/animation/background, thêm tilt**

```css
.profile-card {
  position: relative;
  width: 100%;
  max-width: 100%;
  border-radius: var(--radius-card);
  background: transparent;
  box-shadow: var(--shadow-card);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) translateZ(0);
  transform-style: preserve-3d;
}
```

Width/max-width chuyển sang `.card-stage`. Không đặt `transition` cho
`transform` vì JS đã lerp từng frame; transition sẽ tạo lag kép.

- [ ] **Step 2: Thêm `.card-stage` ngay trước `.profile-card`**

```css
.card-stage {
  position: relative;
  width: clamp(320px, 92vw, 600px);
  max-width: 600px;
  perspective: 1100px;
  transform-style: preserve-3d;
  animation: cardIn 600ms var(--ease-out) both;
}

.card-stage.is-holo:hover .profile-card {
  will-change: transform;
}

.card-stage.is-holo:not(.is-active) .holo-spot,
.card-stage.is-holo:not(.is-active) .holo-sheen {
  opacity: 0;
}
```

Entry animation `cardIn` giữ nguyên trên stage, không xung đột với tilt trên
`.profile-card`.

- [ ] **Step 3: Thêm background + rim layers**

```css
.card-media,
.card-scrim,
.card-rim {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.card-media {
  z-index: 0;
  background-image: var(--card-bg-image);
  background-position: center;
  background-size: cover;
  opacity: var(--card-bg-opacity);
  filter: blur(var(--card-bg-blur)) saturate(108%);
  transform: scale(var(--card-bg-scale));
}

.card-scrim {
  z-index: 1;
  background:
    radial-gradient(ellipse 70% 55% at 18% 8%, var(--accent-glow-soft), transparent 65%),
    linear-gradient(
      180deg,
      rgba(22, 25, 31, 0.35) 0%,
      rgba(22, 25, 31, 0.78) 46%,
      rgba(22, 25, 31, 0.92) 100%
    );
}

.card-rim {
  z-index: 5;
  padding: 1px;
  border-radius: inherit;
  background: radial-gradient(
    340px circle at var(--rim-x, 50%) var(--rim-y, 0%),
    rgba(154, 235, 230, 0.9),
    rgba(176, 140, 240, 0.45) 38%,
    transparent 68%
  );
  -webkit-mask:
    linear-gradient(#000 0 0) content-box,
    linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask:
    linear-gradient(#000 0 0) content-box,
    linear-gradient(#000 0 0);
  mask-composite: exclude;
  opacity: 0;
  transition: opacity var(--dur-base) var(--ease-out);
}
```

`padding:1px` + mask `content-box` + `exclude` tạo viền 1px. Nếu browser không
hỗ trợ mask-composite, viền biến mất nhưng border gốc vẫn còn (fallback ở Task 6).

- [ ] **Step 4: Đặt z-index cho các lớp con**

Thêm ngay sau block trên:

```css
.banner {
  z-index: 2;
}

.identity {
  z-index: 4;
}

.card {
  z-index: 3;
}
```

Các rule này bổ sung, không thay rule gốc; `.banner`/`.identity` đã có
`position: relative` nên z-index có hiệu lực.

- [ ] **Step 5: Làm `.card` trong suốt + tạo stacking context**

Sửa `.card` tại dòng 456:

```css
.card {
  position: relative;
  z-index: 3;
  background: transparent;
  padding: var(--space-7) var(--space-5) var(--space-4);
  margin-top: 0;
  border-bottom-left-radius: var(--radius-card);
  border-bottom-right-radius: var(--radius-card);
  isolation: isolate;
}
```

- [ ] **Step 6: Thêm holo layers + đảm bảo nội dung nổi trên**

```css
.holo-foil,
.holo-sheen,
.holo-spot {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  opacity: 0;
  transition: opacity var(--dur-base) var(--ease-out);
}

.holo-foil {
  opacity: var(--holo-foil-opacity);
  background: conic-gradient(
    from 210deg at 50% 50%,
    rgba(76, 202, 193, 0) 0deg,
    rgba(76, 202, 193, 0.55) 70deg,
    rgba(176, 140, 240, 0.55) 140deg,
    rgba(241, 221, 178, 0.35) 210deg,
    rgba(76, 202, 193, 0) 300deg
  );
  mix-blend-mode: screen;
  -webkit-mask-image: linear-gradient(180deg, transparent 0%, #000 18%, #000 82%, transparent 100%);
  mask-image: linear-gradient(180deg, transparent 0%, #000 18%, #000 82%, transparent 100%);
}

.holo-sheen {
  inset: -20%;
  opacity: var(--holo-sheen-opacity);
  overflow: hidden;
  mix-blend-mode: screen;
}

.holo-sheen::before {
  content: "";
  position: absolute;
  inset: -40%;
  background: linear-gradient(
    115deg,
    transparent 38%,
    rgba(255, 255, 255, 0.16) 48%,
    rgba(154, 235, 230, 0.1) 54%,
    transparent 64%
  );
  transform: translate3d(var(--sheen-x, 0px), var(--sheen-y, 0px), 0);
}

.holo-spot {
  inset: -50%;
  opacity: var(--holo-spot-opacity);
  background: radial-gradient(
    circle at 50% 50%,
    rgba(255, 255, 255, 0.12) 0,
    rgba(76, 202, 193, 0.1) 30%,
    transparent 68%
  );
  transform: translate3d(var(--spot-x, 0px), var(--spot-y, 0px), 0);
  mix-blend-mode: screen;
}

.card > :not(.holo-foil):not(.holo-sheen):not(.holo-spot) {
  position: relative;
  z-index: 1;
}
```

`holo-spot` là layer 200% kích thước `.card`, gradient cố định ở tâm; JS chỉ
dịch `transform` — composite-only, không repaint gradient mỗi frame.
Tương tự sheen dịch pseudo-element, không đổi `background-position`.

- [ ] **Step 7: Kiểm tra tĩnh**

Mở trang, chưa cần JS: card phải có ảnh nền mờ, foil màu nhẹ, không có text
nào bị lớp holo che. Nếu text mờ, giảm `--holo-foil-opacity` còn `0.12`.

---

## 7. Task 4 — Connection tile: flashlight, rim, ripple

**Files:**
- Modify: `styles/style.css:728-783` (`.platform` + pseudo-elements)

- [ ] **Step 1: Nâng `.platform` thành surface có spotlight**

```css
.platform {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 10px var(--space-3);
  background: var(--surface-elevated);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-soft);
  text-decoration: none;
  color: var(--text-primary);
  transition:
    background-color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
  min-width: 0;
  overflow: hidden;
  isolation: isolate;
}
```

`overflow: hidden` để ripple không tràn; focus ring chuyển vào trong ở step 3.
`isolation` giữ pseudo-element không trộn với nền ngoài.

- [ ] **Step 2: Thêm spotlight + rim**

```css
.platform::before,
.platform::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  border-radius: inherit;
  opacity: 0;
  transition: opacity var(--dur-fast) var(--ease-out);
}

.platform::before {
  z-index: 0;
  background: radial-gradient(
    150px circle at var(--lx, 50%) var(--ly, 50%),
    var(--tile-glow),
    transparent 70%
  );
}

.platform::after {
  z-index: 2;
  padding: 1px;
  background: radial-gradient(
    180px circle at var(--lx, 50%) var(--ly, 50%),
    var(--tile-accent),
    transparent 62%
  );
  -webkit-mask:
    linear-gradient(#000 0 0) content-box,
    linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask:
    linear-gradient(#000 0 0) content-box,
    linear-gradient(#000 0 0);
  mask-composite: exclude;
}

.platform[data-accent="steam"] {
  --tile-accent: #66c0f4;
  --tile-glow: rgba(102, 192, 244, 0.22);
}

.platform[data-accent="tiktok"] {
  --tile-accent: #ff4d8d;
  --tile-glow: rgba(255, 77, 141, 0.22);
}

.platform[data-accent="github"] {
  --tile-accent: #d7e2ea;
  --tile-glow: rgba(215, 226, 234, 0.2);
}

.platform:hover::before,
.platform:hover::after,
.platform:focus-visible::before,
.platform:focus-visible::after {
  opacity: 1;
}

.platform > :not(.tile-ripple) {
  position: relative;
  z-index: 1;
}
```

- [ ] **Step 3: Hover/focus/active + focus ring trong**

Thay block hover/focus hiện tại:

```css
.platform:hover,
.platform:focus-visible {
  background: var(--surface-overlay);
  border-color: var(--tile-accent);
  transform: translateY(-1px);
}

.platform:focus-visible {
  outline: 2px solid var(--accent-400);
  outline-offset: -3px;
}

.platform:active {
  transform: scale(0.985);
}
```

Icon + arrow:

```css
.platform-icon {
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  transition: transform var(--dur-base) var(--ease-out), filter var(--dur-base) var(--ease-out);
}

.platform-username {
  flex: 1 1 auto;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
  transition: color var(--dur-fast) var(--ease-out);
}

.connect {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  opacity: 0.55;
  transition: opacity var(--dur-fast) var(--ease-out), transform var(--dur-base) var(--ease-out);
  filter: invert(80%) sepia(20%) saturate(180%) hue-rotate(135deg) brightness(95%) contrast(90%);
}

.platform:hover .platform-icon,
.platform:focus-visible .platform-icon {
  transform: translateY(-2px) scale(1.08);
  filter: drop-shadow(0 0 8px var(--tile-accent));
}

.platform:hover .connect,
.platform:focus-visible .connect {
  opacity: 1;
  transform: translate(2px, -2px);
}

.platform:hover .platform-username,
.platform:focus-visible .platform-username {
  color: var(--accent-200);
}
```

- [ ] **Step 4: Ripple**

```css
.tile-ripple {
  position: absolute;
  left: var(--rx, 50%);
  top: var(--ry, 50%);
  width: 12px;
  height: 12px;
  margin: -6px 0 0 -6px;
  z-index: 0;
  border-radius: 50%;
  background: var(--tile-accent);
  pointer-events: none;
  transform: scale(0);
  animation: tileRipple 520ms var(--ease-out) forwards;
}

@keyframes tileRipple {
  from {
    opacity: 0.35;
    transform: scale(0);
  }
  to {
    opacity: 0;
    transform: scale(18);
  }
}
```

Ripple dùng `transform`/`opacity`; `background` tĩnh. `z-index: 0` nằm dưới
nội dung (`z-index:1`), nên chữ vẫn đọc được.

- [ ] **Step 5: Fallback khi mask không hỗ trợ**

Thêm cuối block tile:

```css
@supports not ((mask-composite: exclude) or (-webkit-mask-composite: xor)) {
  .platform::after {
    display: none;
  }

  .platform:hover,
  .platform:focus-visible {
    border-color: var(--tile-accent);
  }
}
```

---

## 8. Task 5 — `scripts/holo.js` (module sâu, một interface)

**Files:**
- Create: `scripts/holo.js`

**Interface:**

```js
window.HoloCard.init(root?) // -> { destroy(): void }
```

- `root` mặc định `document.querySelector("[data-holo]")`.
- Không có root / thiếu layer / reduced-motion / pointer thô → trả `destroy` rỗng.
- Tự init sau `DOMContentLoaded`; expose `window.HoloCard` để test.
- Toàn bộ state nằm trong closure; caller không cần biết tile/lerp/ripple.

- [ ] **Step 1: Tạo file với nội dung sau**

```js
(function () {
  "use strict";

  const LERP = 0.12;
  const ROOT_SELECTOR = "[data-holo]";

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function init(root = document.querySelector(ROOT_SELECTOR)) {
    if (!root) return { destroy() {} };

    const card = root.querySelector(".profile-card");
    const spot = root.querySelector(".holo-spot");
    const sheen = root.querySelector(".holo-sheen");
    const rim = root.querySelector(".card-rim");
    if (!card || !spot || !sheen || !rim) return { destroy() {} };

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (motionQuery.matches || !pointerQuery.matches) return { destroy() {} };

    const MAX_TILT =
      parseFloat(getComputedStyle(root).getPropertyValue("--holo-tilt")) || 1.7;

    let frameId = 0;
    let currentX = 0;
    let currentY = 0;
    let targetX = 0;
    let targetY = 0;
    let pointerX = 0;
    let pointerY = 0;
    let activeTile = null;
    let tileX = 0;
    let tileY = 0;
    let stageRect = null;
    let destroyed = false;

    root.classList.add("is-holo");

    function measure() {
      stageRect = root.getBoundingClientRect();
      return stageRect;
    }

    function schedule() {
      if (!frameId && !destroyed) {
        frameId = window.requestAnimationFrame(frame);
      }
    }

    function frame() {
      frameId = 0;
      if (destroyed) return;

      currentX += (targetX - currentX) * LERP;
      currentY += (targetY - currentY) * LERP;
      card.style.transform =
        "rotateX(" + currentX.toFixed(3) + "deg) " +
        "rotateY(" + currentY.toFixed(3) + "deg) translateZ(0)";

      const rect = stageRect || measure();
      const dx = pointerX - (rect.left + rect.width / 2);
      const dy = pointerY - (rect.top + rect.height / 2);

      spot.style.setProperty("--spot-x", dx.toFixed(1) + "px");
      spot.style.setProperty("--spot-y", dy.toFixed(1) + "px");
      sheen.style.setProperty("--sheen-x", (dx * 0.35).toFixed(1) + "px");
      sheen.style.setProperty("--sheen-y", (dy * 0.2).toFixed(1) + "px");
      rim.style.setProperty("--rim-x", (pointerX - rect.left).toFixed(1) + "px");
      rim.style.setProperty("--rim-y", (pointerY - rect.top).toFixed(1) + "px");

      if (activeTile) {
        activeTile.style.setProperty("--lx", tileX.toFixed(1) + "px");
        activeTile.style.setProperty("--ly", tileY.toFixed(1) + "px");
        activeTile.style.setProperty("--tile-lit", "1");
      }

      const settled =
        Math.abs(targetX - currentX) < 0.01 &&
        Math.abs(targetY - currentY) < 0.01;

      if (!settled) schedule();
    }

    function clearTile() {
      if (activeTile) {
        activeTile.style.setProperty("--tile-lit", "0");
      }
      activeTile = null;
    }

    function onPointerEnter(event) {
      pointerX = event.clientX;
      pointerY = event.clientY;
      stageRect = measure();
      root.classList.add("is-active");
      rim.style.opacity = "1";
      schedule();
    }

    function onPointerMove(event) {
      if (destroyed) return;

      pointerX = event.clientX;
      pointerY = event.clientY;

      stageRect = measure();
      const nx = clamp((event.clientX - stageRect.left) / stageRect.width, 0, 1);
      const ny = clamp((event.clientY - stageRect.top) / stageRect.height, 0, 1);
      targetX = -(ny - 0.5) * 2 * MAX_TILT;
      targetY = (nx - 0.5) * 2 * MAX_TILT;

      const tile =
        event.target instanceof Element
          ? event.target.closest(".platform")
          : null;

      if (tile !== activeTile) {
        clearTile();
        activeTile = tile;
      }

      if (tile) {
        const tileRect = tile.getBoundingClientRect();
        tileX = event.clientX - tileRect.left;
        tileY = event.clientY - tileRect.top;
      }

      schedule();
    }

    function onPointerLeave() {
      targetX = 0;
      targetY = 0;
      clearTile();
      root.classList.remove("is-active");
      rim.style.opacity = "0";
      schedule();
    }

    function onPointerDown(event) {
      if (event.button !== 0 || event.target === null) return;
      const tile =
        event.target instanceof Element
          ? event.target.closest(".platform")
          : null;
      if (!tile) return;

      const rect = tile.getBoundingClientRect();
      const ripple = document.createElement("span");
      ripple.className = "tile-ripple";
      ripple.style.setProperty("--rx", event.clientX - rect.left + "px");
      ripple.style.setProperty("--ry", event.clientY - rect.top + "px");
      ripple.addEventListener("animationend", () => ripple.remove(), {
        once: true,
      });
      tile.appendChild(ripple);
    }

    function reset() {
      targetX = 0;
      targetY = 0;
      currentX = 0;
      currentY = 0;
      pointerX = 0;
      pointerY = 0;
      clearTile();
      root.classList.remove("is-active");
      card.style.transform = "";
      rim.style.opacity = "0";
      rim.style.removeProperty("--rim-x");
      rim.style.removeProperty("--rim-y");
      spot.style.removeProperty("--spot-x");
      spot.style.removeProperty("--spot-y");
      sheen.style.removeProperty("--sheen-x");
      sheen.style.removeProperty("--sheen-y");
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      reset();
      root.classList.remove("is-holo");
      root.removeEventListener("pointerenter", onPointerEnter);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerleave", onPointerLeave);
      root.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onWindowBlur);
      motionQuery.removeEventListener("change", onMotionChange);
    }

    function onVisibilityChange() {
      if (document.hidden) reset();
    }

    function onWindowBlur() {
      reset();
    }

    function onMotionChange(event) {
      if (event.matches) destroy();
    }

    root.addEventListener("pointerenter", onPointerEnter);
    root.addEventListener("pointermove", onPointerMove);
    root.addEventListener("pointerleave", onPointerLeave);
    root.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onWindowBlur);
    motionQuery.addEventListener("change", onMotionChange);

    return { destroy };
  }

  window.HoloCard = { init };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => init());
  } else {
    init();
  }
})();
```

- [ ] **Step 2: Kiểm tra cú pháp**

```bash
node --check scripts/holo.js
```

Expected: exit code 0, không output.

- [ ] **Step 3: Kiểm tra module không chạy trên mobile**

Trong DevTools, bật device emulation (pointer coarse) rồi reload:

```js
document.querySelector("[data-holo]").classList.contains("is-holo")
```

Expected: `false`. Không có style transform inline trên `.profile-card`.

- [ ] **Step 4: Kiểm tra `destroy()`**

```js
window.HoloCard.init().destroy();
```

Expected: `is-holo` bị remove, `transform` inline rỗng, rAF dừng, không còn
listener (di chuột không đổi transform).

---

## 9. Task 6 — Responsive, reduced-motion, reduced-transparency, no-JS

**Files:**
- Modify: `styles/style.css:1272-1396`

- [ ] **Step 1: Mobile (`max-width: 640px`)**

Thêm vào media hiện có:

```css
  .card-stage {
    width: 100%;
    max-width: 100%;
  }

  .card-media {
    --card-bg-image: url("../public/bg_mobile.webp");
    --card-bg-opacity: 0.16;
    --card-bg-blur: 1px;
  }

  .holo-spot,
  .holo-sheen {
    display: none;
  }

  .holo-foil {
    opacity: calc(var(--holo-foil-opacity) * 0.7);
  }
```

Mobile không có tilt/spotlight/sheen. Ảnh nền nhẹ hơn, blur thấp để tiết kiệm GPU.

- [ ] **Step 2: Tablet giữ width cũ**

Trong `@media (min-width: 641px) and (max-width: 900px)` đổi `.profile-card`
thành `.card-stage`:

```css
  .card-stage {
    width: clamp(420px, 88vw, 560px);
  }
```

- [ ] **Step 3: Reduced motion**

Thêm vào `@media (prefers-reduced-motion: reduce)`:

```css
  .profile-card {
    transform: none !important;
  }

  .holo-sheen,
  .holo-spot,
  .card-rim {
    display: none;
  }

  .holo-foil {
    opacity: calc(var(--holo-foil-opacity) * 0.6);
  }

  .platform::before,
  .platform::after {
    transition: none;
  }

  .tile-ripple {
    display: none;
  }
```

`holo.js` đã tự không init khi reduced motion; CSS này là lớp bảo vệ thứ hai
cho trường hợp JS chạy trước khi media query đổi.

- [ ] **Step 4: Reduced transparency**

Thêm vào `@media (prefers-reduced-transparency: reduce)`:

```css
  .card-media {
    display: none;
  }

  .card-scrim {
    background: var(--surface-card);
  }

  .holo-foil {
    opacity: 0;
  }

  .platform {
    background: var(--surface-elevated);
  }
```

Card gần đục hoàn toàn, không phụ thuộc ảnh nền.

- [ ] **Step 5: No-JS**

Thêm vào `<style>` bên trong `<noscript>` hiện có (index.html:290), cùng chỗ
với rule `.music-player`:

```css
  .card-rim {
    display: none;
  }
```

Không cần ẩn foil/sheen/spot: chúng tĩnh, opacity thấp, vẫn đẹp. Tile hover
vẫn hoạt động bằng CSS. Không cần đặt `transform: none` vì mặc định đã không
có transform inline khi JS không chạy.

- [ ] **Step 6: `prefers-reduced-transparency` cho `.profile-card`**

Nếu browser hỗ trợ, thêm:

```css
  .profile-card {
    background: var(--surface-card);
  }
```

để tránh trường hợp `.card-media` bị ẩn nhưng `.profile-card` vẫn trong suốt.

---

## 10. Task 7 — Cập nhật tài liệu

**Files:**
- Modify: `README.md` (Features + Project structure)
- Modify: `DOCUMENTATION.md` (Design tokens)

- [ ] **Step 1: README Features**

Thêm 3 bullet:

```md
- **Pointer hologram** — the card tilts up to 1.7°, with foil, sheen, and a
  spotlight that follow the cursor; disabled for touch and reduced motion.
- **Interactive connection tiles** — per-platform accent, pointer spotlight,
  lit 1px rim, icon lift, arrow slide, and a 520ms ripple.
- **Card-local background image** — `bg.webp` at 22% opacity behind the card,
  with a scrim that keeps body text above 4.5:1.
```

- [ ] **Step 2: README Project structure**

Thêm dòng dưới `scripts/sub.js`:

```text
  holo.js           Pointer hologram, tile spotlight, ripple (defer)
```

- [ ] **Step 3: DOCUMENTATION tokens**

Thêm mục sau bảng Surface tokens:

```md
### Hologram + background tokens

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--holo-max` | `1` | Công tắc cường độ: `0` tắt, `1` mặc định |
| `--holo-foil-opacity` | `0.18 × --holo-max` | Lớp conic iridescent |
| `--holo-sheen-opacity` | `0.5 × --holo-max` | Vệt sáng chéo |
| `--holo-spot-opacity` | `0.75 × --holo-max` | Spotlight theo pointer |
| `--holo-tilt` | `1.7deg` | Tilt tối đa mỗi trục |
| `--card-bg-image` | `url("../public/bg.webp")` | Ảnh nền riêng của card |
| `--card-bg-opacity` | `0.22` | Độ hiện ảnh nền |
| `--card-bg-blur` | `2px` | Blur ảnh nền card |
| `--card-bg-scale` | `1.06` | Chống lộ mép khi parallax |
| `--tile-accent` | `var(--accent-400)` | Accent mặc định của tile |
| `--tile-glow` | `rgba(76, 202, 193, 0.22)` | Spotlight nền của tile |

Đổi `--holo-max` trong `:root` là đủ để tắt/giảm toàn bộ hologram.
```

- [ ] **Step 4: Kiểm tra tài liệu**

```bash
git diff --check
```

Expected: không có whitespace error.

---

## 11. Task 8 — Verification matrix

**Files:** none.

- [ ] **Step 1: Render đủ width**

Dùng browser tool/Playwright, chụp full-page:

| Width × Height | Kỳ vọng |
|---|---|
| `320×568` | Không scroll ngang; tile 1 cột; chữ không bị cắt |
| `375×812` | Không scroll ngang; touch target ≥ 44px |
| `390×844` | Mobile thực tế; nền nhẹ, không tilt |
| `768×1024` | 2 cột tile; card ≤ 560px |
| `1024×768` | Không tràn; holo hoạt động |
| `1440×900` | Card 600px, căn giữa |
| `2560×1440` | Card vẫn 600px, không kéo giãn |

- [ ] **Step 2: Short landscape + zoom**

- `812×375`: nội dung vẫn đọc được, không dialog bị che.
- `320×256` @ 400% zoom: không scroll ngang, text reflow.
- `1024` @ 200% text: label tile không đè icon; `platform-username` ellipsis
  hoặc wrap, không tràn.

- [ ] **Step 3: Tương tác chuột**

- Rê chuột vào card: tilt mượt, tối đa ±1.7°, không nhòe chữ.
- Rê qua tile: spotlight bám pointer, viền sáng đúng vùng gần pointer, icon
  nhấc lên, arrow trượt.
- Bấm tile: ripple 520ms, link mở tab mới đúng.
- Rời card: về neutral, không còn rAF chạy (Performance panel: không có
  `requestAnimationFrame` liên tục).

- [ ] **Step 4: Keyboard**

- `Tab` tới từng tile: `:focus-visible` hiện viền + spotlight, outline 2px
  nằm trong tile.
- `Enter` mở link.
- Không có control nào chỉ xuất hiện khi hover.

- [ ] **Step 5: Contrast**

Kiểm tra tại vùng sáng nhất của ảnh nền (góc trên trái card):

```js
// Dán vào DevTools Console
const s = getComputedStyle(document.querySelector(".about-me"));
console.log("about", s.color);

function luminance(rgb) {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const l1 = luminance(a);
  const l2 = luminance(b);
  return ((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2);
}
```

Đo pixel nền thực tế bằng color picker tại 3 điểm: trên `About`, trên role pill,
trên username tile. Yêu cầu:

- Body text `--text-secondary` trên nền: **≥ 4.5:1** (mục tiêu 7:1).
- Text chính `--text-primary`: **≥ 7:1**.
- Accent link `--accent-300` trên nền: **≥ 4.5:1**.

Nếu dưới ngưỡng: tăng `--card-scrim` stop giữa từ `0.78` lên `0.84`, hoặc
giảm `--card-bg-opacity` từ `0.22` xuống `0.18`.

- [ ] **Step 6: Reduced motion + transparency**

- DevTools → Rendering → `prefers-reduced-motion: reduce`:
  - Không tilt, không spotlight, không ripple, không transition.
  - `holo.js` không thêm `is-holo`.
- `prefers-reduced-transparency: reduce`:
  - Không còn ảnh nền card; card đục; chữ rõ.

- [ ] **Step 7: Console + network**

- Không error mới.
- Không 404 cho `bg.webp`, `bg_mobile.webp`, `holo.js`.
- Lanyard 404 cũ vẫn được guard; không có exception.

- [ ] **Step 8: Performance**

Performance panel, CPU 4× slowdown:

- Không long task > 50ms khi rê chuột.
- Chỉ `transform`/`opacity` xuất hiện trong animation frames.
- Không layout shift khi hover (CLS ~0).
- `will-change: transform` chỉ có trên `.profile-card` khi `.is-holo:hover`.

- [ ] **Step 9: Diff check**

```bash
git diff --check
git status --short
```

Expected: chỉ các file trong bảng File structure thay đổi.

---

## 12. Task 9 — Commit & rollback

**Files:** all.

- [ ] **Step 1: Commit**

```bash
git add index.html styles/style.css scripts/holo.js README.md DOCUMENTATION.md docs/superpowers/specs/2026-12-06-hologram-profile-card-design.md docs/superpowers/plans/2026-12-06-hologram-profile-card.md
git commit -m "feat: add pointer hologram and interactive connection tiles

Add a card stage with a subtle pointer tilt, additive foil/sheen/spot
layers, a pointer-lit 1px rim, and per-platform tile spotlights with
ripple. A card-local background image sits behind a contrast scrim.
Touch and reduced-motion keep the static card."
```

- [ ] **Step 2: Rollback sau khi commit**

```bash
git revert --no-edit <commit-sha>
```

- [ ] **Step 3: Rollback trước khi commit**

```bash
git apply -R docs/superpowers/plans/2026-12-06-baseline.patch
rm scripts/holo.js
```

Nếu patch baseline không còn khớp, dùng:

```bash
git checkout -- index.html styles/style.css README.md DOCUMENTATION.md
rm -f scripts/holo.js
```

- [ ] **Step 4: Xác nhận rollback**

```bash
git status --short
node --check scripts/holo.js
```

Sau rollback, `holo.js` không còn; trang trở lại card tĩnh, không tilt, không
layer mới. Chạy lại baseline screenshots để so sánh.

---

## 13. Acceptance checklist

- [ ] `.card-stage` tồn tại; `cardIn` chạy trên stage, tilt chạy trên card.
- [ ] Card có ảnh nền riêng, opacity 0.22 desktop / 0.16 mobile; scrim giữ contrast.
- [ ] Holo foil + sheen + spot nằm dưới chữ; không che text.
- [ ] Pointer tilt tối đa ±1.7°, lerp 0.12, về neutral khi rời.
- [ ] Viền card sáng gần pointer, 1px, không chạy beam liên tục.
- [ ] 3 tile có `data-accent`, spotlight local, rim, icon/arrow motion, ripple.
- [ ] `:focus-visible` rõ ràng, outline không bị `overflow:hidden` cắt.
- [ ] Touch/coarse pointer: không init `holo.js`, không tilt/spotlight.
- [ ] Reduced motion: không animation, không rAF, holo tĩnh hoặc ẩn.
- [ ] Reduced transparency: card đục, không ảnh nền.
- [ ] No-JS: card vẫn đẹp, tile hover CSS vẫn hoạt động.
- [ ] 320/375/768/1024/1440/2560, 812×375, 400% zoom, 200% text không tràn.
- [ ] Contrast body ≥ 4.5:1, primary ≥ 7:1.
- [ ] Console sạch, không 404 mới, `node --check` pass.
- [ ] `git diff --check` sạch; rollback đã test.

---

## 14. Ghi chú thiết kế đã chốt

- **Không dùng `backdrop-filter`** cho holo: nền tối + ít cấu trúc, đúng lỗi
  Liquid Glass trước đây. Chỉ additive light (`screen`, gradient).
- **Không animate beam xoay liên tục**: thay bằng viền radial-gradient masked
  theo pointer — mượt hơn, ít paint hơn, đúng ý "viền sống".
- **Không dùng `transition: all`**: mọi transition liệt kê property cụ thể.
- **Không ghi CSS variable lên container lớn mỗi frame**: spot/sheen/rim/tile
  nhận biến trên chính element tiêu thụ; card nhận `transform` trực tiếp.
- **Không thêm dependency**: không GSAP, không Three.js, không package.json.
- **Không đổi nội dung profile**: chỉ thêm layer/attribute/script.
