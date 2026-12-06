# Hologram Profile Card — Thiết kế & phương án

**Ngày:** 2026-12-06
**Repo:** `D:\VSCode\card`
**Live:** https://tuananh2901.github.io/card/
**Trạng thái:** Đề xuất, chưa triển khai

---

## 1. Mục tiêu

Nâng cấp profile card Discord hiện tại bằng ba nhóm tương tác, giữ nguyên
tính chất static, không framework, không build step:

1. **Box link tương tác** — mỗi connection tile phản hồi theo con trỏ, có
   spotlight, viền sáng, icon nhấc lên, mũi tên trượt, ripple khi bấm.
2. **Hologram 3D theo vị trí chuột** — card nghiêng rất nhẹ theo con trỏ,
   lớp foil iridescent + vệt sáng + đốm sáng di chuyển, viền card sáng theo
   vị trí con trỏ.
3. **Ảnh nền riêng + opacity phù hợp** — một lớp ảnh nền trong card, tách khỏi
   ảnh nền trang, có scrim đủ tối để giữ độ tương phản chữ.

Ngoài ra: parallax nhẹ cho banner/avatar, micro-interaction cho role pill và
music player, fallback đầy đủ cho mobile / reduced-motion / reduced-transparency.

## 2. Hiện trạng đo được (2026-12-06)

| Hạng mục | Giá trị |
|---|---|
| Kích thước card @1280×800 | `600 × 890.75 px` |
| Nền card | `#16191f` đục hoàn toàn (`--surface-card`) |
| Nền trang | `.page::before` = `bg.webp`, `blur(8px) saturate(110%)`, blend `darken` |
| Overflow card | `hidden`, radius `14px` |
| Script | `script.js` (Lanyard), `sub.js`, `music.js` |
| Lanyard API | `404 user_not_monitored` cho `486880147987759135` |
| Trạng thái live | Không cập nhật; script hiện tại guard `if (presence)` nên không throw, nhưng dữ liệu đứng yên |
| Ảnh nặng | `banner.webp` 1.61 MB, `av2.webp` 1.15 MB, `aqua.gif` 1.16 MB, `bg.webp` 444 KB |

**Bài học từ Liquid Glass (đã revert):** repo từng thử `backdrop-filter` +
displacement map và thất bại vì nền chỉ là một ảnh tối, blur, ít cấu trúc.
Kế hoạch này **không** dùng refraction/backdrop-filter cho hiệu ứng chính.
Hologram được tạo bằng **lớp sáng cộng thêm** (`screen`, `overlay`, gradient),
không phụ thuộc chi tiết nền — đúng loại hiệu ứng hoạt động tốt trên nền tối.

## 3. Tham chiếu Gemini — đã đọc gì

Link `https://share.gemini.google/ZIxCDobbPPuM` là một **Gemini immersive app**
(NEKO.KEY — anime cyberpunk key store), không phải chat thường. Khi mở public
link, Gemini hiện disclaimer "This app was created by another person"; nội dung
app được tải qua `batchexecute` (`rpcids=ujx1Bf`). Đã trích được toàn bộ JSX
tham chiếu (~249 KB) và các kỹ thuật chính:

| Kỹ thuật trong reference | Thông số |
|---|---|
| Card tilt theo chuột | `perspective(1100px)`, `rotateX/Y ±4deg`, scale `1.01`, easing `240ms` |
| Spotlight theo chuột | `radial-gradient(380px circle at x% y%, gold 0.16, red 0.06, transparent 72%)` |
| Viền beam | gradient 5 màu, `background-size: 280%`, animation `5.5s` |
| Nền nhiều tầng | ảnh anime `opacity 0.24` + scrim + radial accent + canvas hạt |
| Canvas ambient | 38 đom đóm + 28 cánh sakura, depth 0–1, `shadowBlur` |
| Nhân vật nhìn theo chuột | `rotateX ±15deg`, `rotateY ±22deg`, easing `0.14` |
| Ripple button | scale 0→18, `520ms`, easing `cubic-bezier(.22,1,.36,1)` |

**Nên mượn:** tilt biên độ nhỏ, spotlight local, ripple, lớp nền nhiều tầng,
easing và thời lượng.

**Không nên bê nguyên:** palette gold/red wafū (lệch identity aqua hiện tại),
canvas sakura dày (nặng và ồn cho một profile card), beam chạy liên tục
(tốn GPU, gây mất tập trung).

## 4. Ba phương án

### Phương án A — Static Holo (CSS-only)

- Không JS. Hover tile → spotlight cố định ở giữa, lift, border sáng.
- Card có foil tĩnh + vệt sáng chạy bằng animation.
- Có lớp ảnh nền trong card.
- **Ưu:** ít rủi ro, ít code, không ảnh hưởng performance.
- **Nhược:** không theo vị trí chuột → không đáp ứng yêu cầu chính.
- **Công:** ~0.5 ngày.

### Phương án B — Aurora Holo Core (khuyến nghị)

- Pointer engine vanilla JS (~130 dòng) set CSS variables bằng rAF.
- Card tilt tối đa `±1.7deg` mỗi trục, parallax banner/avatar/nền.
- 3 lớp hologram: foil (conic iridescent), sheen (vệt trắng chéo), spot (đốm sáng).
- Viền card sáng 1px theo vị trí con trỏ (radial-gradient + mask), không xoay
  beam liên tục.
- Connection tile: spotlight local, accent riêng từng platform, icon/arrow motion, ripple.
- Lớp ảnh nền trong card + scrim + opacity token.
- Fallback đầy đủ: mobile không tilt, reduced-motion tắt hết, no-JS vẫn đẹp.
- **Ưu:** đúng yêu cầu, vẫn dependency-free, chi phí GPU thấp, dễ rollback.
- **Nhược:** thêm 1 file JS và ~250 dòng CSS; cần QA 3 breakpoint.
- **Công:** ~1–1.5 ngày.

### Phương án C — Holo Max (reference-inspired)

- Toàn bộ B, cộng:
  - Canvas ambient (24 hạt bụi + 12 cánh hoa, depth).
  - Tilt riêng từng tile (`±3deg`).
  - Music progress bar nhạy theo nhịp (Web Audio analyser).
  - Theme presets (`aqua | neon | gold`) đổi bằng `data-theme`.
- **Ưu:** gần với reference nhất, rất “show”.
- **Nhược:** pin/CPU cao hơn, dễ rối mắt, thêm nhiều bề mặt lỗi, không hợp
  thẩm mỹ Discord card tối giản. Web Audio cần user gesture và có thể lỗi CORS.
- **Công:** ~2–3 ngày.

**Khuyến nghị: B.** C chỉ nên làm sau khi B ổn định, và đặt sau flag
`data-holo="max"` để tắt được.

## 5. Hướng thẩm mỹ

| Hướng | Palette | Ghi chú |
|---|---|---|
| **Aurora Aqua (khuyến nghị)** | aqua `#4ccac1` + violet `#b08cf0` + champagne `#f1ddb2` | Giữ identity Genshin hiện tại; iridescent nhẹ, không phá contrast |
| Cyber Neon | magenta `#ec4899` + cyan `#06b6d4` | Giống reference hơn nhưng lệch palette, cần đo lại toàn bộ contrast |
| Gold Wafū | gold `#d4af37` + đỏ `#9f1239` | Đẹp nhưng phải re-theme cả card; ngoài scope |

**Chốt:** B + Aurora Aqua.

## 6. Thiết kế chi tiết

### 6.1 Cấu trúc lớp

```
.page
└── .card-stage             perspective: 1100px; cardIn animation
    └── .profile-card       tilt transform; overflow: hidden; transparent bg
        ├── .card-media     z0   ảnh nền riêng, opacity thấp
        ├── .card-scrim     z1   gradient tối giữ contrast
        ├── .card-rim       z5   viền 1px sáng theo pointer
        ├── .banner         z2   ảnh banner + shade + holo riêng
        ├── .identity       z4   avatar, badge (nổi trên banner)
        └── .card           z3
            ├── .holo-foil  z0   conic iridescent
            ├── .holo-sheen z0   vệt sáng chéo
            ├── .holo-spot  z0   spotlight
            └── nội dung    z1   text, roles, connections, music
```

`cardIn` chạy trên `.card-stage`; tilt chạy trên `.profile-card` để hai transform
không ghi đè nhau. Hologram nằm **trên nền card nhưng dưới chữ**, nên không bao
giờ làm bẩn text. Card body dùng nền trong suốt để ảnh nền và hologram xuyên qua.

### 6.2 Token mới

```css
:root {
  --holo-max: 1;

  --holo-foil-opacity: calc(0.18 * var(--holo-max));
  --holo-sheen-opacity: calc(0.5 * var(--holo-max));
  --holo-spot-opacity: calc(0.75 * var(--holo-max));
  --holo-tilt: 1.7deg;

  --card-bg-image: url("../public/bg.webp");
  --card-bg-opacity: 0.22;
  --card-bg-blur: 2px;
  --card-bg-scale: 1.06;

  --tile-accent: var(--accent-400);
  --tile-glow: rgba(76, 202, 193, 0.22);
}
```

`--holo-max` là công tắc cường độ duy nhất: `0` = tắt hologram, `1` = mặc định,
`1.4` = mạnh hơn. Không cần sửa từng gradient.

### 6.3 Thông số tương tác

| Thuộc tính | Giá trị | Lý do |
|---|---|---|
| Tilt tối đa | `±1.7deg` mỗi trục | Đủ thấy 3D, không làm nhòe chữ |
| Easing pointer | lerp `0.12`/frame | Mượt, không trễ |
| Vào/ra | `240–360ms` `cubic-bezier(.16,1,.3,1)` | Khớp token `--ease-out` |
| Foil opacity | `0.18` | Đủ màu, không phá nền |
| Sheen opacity | `0.50` (trắng `0.16`) | Vệt sáng nhẹ |
| Spot opacity | `0.75` (trắng `0.12`) | Đốm sáng theo chuột |
| Card rim | 1px, radial-gradient + mask, theo pointer | Viền sống, không chạy beam liên tục |
| Tile spotlight | `150px`, accent 22% | Local, rõ khi hover |
| Ripple | `520ms`, scale 0→18 | Khớp reference |

### 6.4 Ảnh nền riêng

- Mặc định dùng `public/bg.webp` (đã có), đổi bằng `--card-bg-image`.
- `opacity: 0.22`, `blur: 2px`, `scale: 1.06` để parallax không lộ mép.
- Scrim 3 stop: `rgba(22,25,31,.35) → .78 → .92`.
- Mobile giảm còn `0.16`, dùng `bg_mobile.webp`, blur `1px`.
- Reduced-transparency ẩn ảnh nền, scrim thành `--surface-card` đục.
- Không đổi ảnh nền trang (`bg.webp` blur `8px`) trong scope này; card là tâm điểm.

### 6.5 Box link tương tác

Mỗi `.platform` nhận:

- `--tile-accent` theo platform (`steam #66c0f4`, `tiktok #ff4d8d`,
  `github #d7e2ea`).
- Spotlight `radial-gradient(150px at var(--lx) var(--ly))`, JS cập nhật `--lx/--ly`.
- Hover/focus: border accent, icon `translateY(-2px) scale(1.08)` + glow,
  arrow `translate(2px,-2px)`, text sáng hơn.
- Active: `scale(.985)`.
- Ripple khi pointerdown; tắt khi reduced-motion.
- Keyboard `:focus-visible` dùng đúng spotlight và border như hover.

### 6.6 Accessibility & performance

- Tất cả lớp hiệu ứng: `aria-hidden="true"`, `pointer-events: none`.
- Chữ luôn nằm trên lớp hologram; sheen tối đa 16% trắng.
- `prefers-reduced-motion: reduce` → không tilt, không spotlight/sheen/rim động,
  không ripple; foil giữ tĩnh ở opacity thấp.
- `prefers-reduced-transparency: reduce` → card đục, ẩn ảnh nền, bỏ blur.
- `(hover: none), (pointer: coarse)` → không init pointer engine.
- Chỉ animate `transform` và `opacity`; một rAF loop; dừng khi pointer rời card;
  reset khi tab hidden; `will-change` chỉ bật trong lúc hover.
- Không ghi CSS variable kế thừa lên container lớn mỗi frame: spot/sheen/rim/tile
  nhận biến trên chính element tiêu thụ; card nhận `transform` trực tiếp.
- Không dùng `backdrop-filter` cho hologram.

### 6.7 Không làm (non-goals)

- Không framework, không build, không package.json.
- Không đổi palette gốc, không đổi bố cục card, không đổi nội dung profile.
- Không sửa `music.js` logic; chỉ thêm style nếu cần.
- Không khôi phục Lanyard (API đang 404) — nằm ngoài scope, ghi nhận riêng.
- Không thêm ảnh raster mới; dùng asset sẵn có.

## 7. Tiêu chí nghiệm thu

1. Rê chuột qua card: tilt + foil + sheen + spot + viền sáng chuyển mượt, rời ra về neutral.
2. Rê chuột qua từng connection tile: spotlight bám con trỏ, icon/arrow chuyển động.
3. Bấm tile: ripple; link vẫn mở đúng tab mới.
4. Ảnh nền card hiện rõ nhưng chữ About/roles vẫn đạt contrast ≥ 4.5:1
   (mục tiêu nội bộ 7:1 với body text).
5. Mobile 390px: không tilt, không tràn, tile bấm được, nền nhẹ hơn.
6. Reduced-motion: mọi hiệu ứng đứng yên, không rAF chạy.
7. Console sạch, không 404 asset mới, không layout shift khi hover.
8. `git diff --check` sạch; rollback bằng `git revert` hoặc checkout 2 file + xóa 1 file.

## 8. Rủi ro & giảm thiểu

| Rủi ro | Giảm thiểu |
|---|---|
| Tilt làm nhòe chữ | Tối đa 1.7deg/trục, `translateZ(0)`, test 1280/390 |
| Sheen phá contrast | Layer dưới chữ, trắng ≤ 0.16, scrim đủ tối, đo bằng screenshot |
| `mask-image` không hỗ trợ | `@supports` fallback: bỏ mask, giảm opacity |
| Mobile tụt FPS | Không init pointer engine; ẩn foil; blur thấp |
| Xung đột `cardIn` animation | Tilt đặt trên `.card-stage`, entry animation giữ trên `.profile-card` |
| Hologram “milky” như Liquid Glass | Không dùng backdrop-filter; chỉ additive blend trên nền tối |
| Viền sáng gây rối | Chỉ hiện khi hover/focus, 1px, opacity ≤ 0.9 |
