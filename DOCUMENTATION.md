# Discord × Genshin Profile Card — Hướng dẫn tùy chỉnh

## Mục lục

1. [Giới thiệu](#giới-thiệu)
2. [Cấu trúc project](#cấu-trúc-project)
3. [Thay đổi User ID](#thay-đổi-user-id)
4. [Thông tin cá nhân](#thông-tin-cá-nhân)
5. [Hình ảnh](#hình-ảnh)
6. [Badges](#badges)
7. [Roles](#roles)
8. [Social links (Connections)](#social-links-connections)
9. [Design tokens](#design-tokens)
10. [Responsive breakpoints](#responsive-breakpoints)
11. [Music player](#music-player)
12. [Message feature (disabled)](#message-feature-disabled)
13. [Chạy project](#chạy-project)

---

## Giới thiệu

Đây là profile card lấy cảm hứng từ giao diện Discord, phối màu theo phong cách Genshin Impact (nền tối, điểm nhấn aqua). Hầu hết nội dung profile (avatar, banner, bio, badges, roles, connections) là **HTML tĩnh**, bạn tự chỉnh sửa trong `index.html`. Chỉ một vài trường live (trạng thái Discord, display name, username, custom status) được lấy tự động qua Lanyard WebSocket.

---

## Cấu trúc project

```
card/
├── index.html                 Trang chính
├── styles/
│   └── style.css              Tất cả design tokens và style
├── scripts/
│   ├── script.js              Kết nối Lanyard WebSocket
│   ├── sub.js                 Copy clipboard, keyboard helpers, lazy loading
│   ├── music.js               Trình phát nhạc + playlist
│   ├── holo.js                Tilt theo chuột, spotlight, rim, highlight tile (Holo B)
│   └── holo-max.js            Ambient canvas + tile tilt tuỳ chọn (flag Holo C)
├── tests/                     Kiểm tra Node test-runner cho Holo + markup tĩnh
├── public/
│   ├── av.webp                Avatar
│   ├── aqua.gif               Khung avatar (decoration overlay)
│   ├── banner.webp            Banner
│   ├── bg.webp                Background desktop
│   ├── bg_mobile.webp         Background mobile
│   ├── mahiro_flex.ico        Favicon
│   ├── badges/                SVG badges Discord
│   ├── status/                SVG trạng thái (online, idle, dnd, offline, streaming)
│   ├── platforms/             SVG icon nền tảng xã hội
│   ├── icons/                 Icon khác (link, cờ, poppy emoji)
│   └── musics/                File nhạc + ảnh bìa cho music player
└── preview.png
```

---

## Thay đổi User ID

**File:** `scripts/script.js` — dòng đầu tiên

```js
const userID = "YOUR_DISCORD_ID";
```

Thay `"YOUR_DISCORD_ID"` bằng ID Discord của bạn.

**Cách lấy Discord ID:**
1. Mở Discord → Settings → Advanced → bật Developer Mode
2. Click chuột phải vào username → Copy User ID

> **Bắt buộc:** Bạn phải tham gia server Lanyard (https://discord.gg/lanyard) thì bot mới đọc được trạng thái của bạn.

---

## Thông tin cá nhân

Tất cả nằm trong `index.html`, selector bên dưới:

| Nội dung | Selector | Ghi chú |
|---|---|---|
| Title (tab trình duyệt) | `<title>` | Nằm trong `<head>` |
| Meta description | `<meta name="description">` | OG description cùng nội dung |
| Display name | `h1.display-name` | Hiển thị lớn, font Cormorant Garamond |
| Username (nút copy) | `button.id.username#textToCopy` | Click để copy, Lanyard ghi đè live |
| Pronouns | `p.pronouns` | Ví dụ: `Kasuga Towa | Tuấn Anh` |
| About Me | `p.about-me` | Nằm trong `section.about-section` |
| Quốc kỳ | `.flag img` | Thay file SVG trong `public/icons/` |
| Favicon | `link[rel="icon"]` trong `<head>` | Trỏ tới `public/mahiro_flex.ico` |

**Ví dụ đổi display name:**
```html
<h1 class="display-name" id="display-name-heading">Tên của bạn</h1>
```

**Ví dụ đổi pronouns:**
```html
<p class="pronouns">Pronoun của bạn</p>
```

**Ví dụ đổi About Me:**
```html
<p class="about-me">
  Nội dung giới thiệu của bạn tại đây.
  <span class="flag">
    <img src="./public/icons/flag-for-flag-vietnam-svgrepo-com.svg" alt="Vietnam flag" width="22" height="16" />
  </span>
</p>
```

---

## Hình ảnh

Thay thế file trực tiếp trong thư mục `public/`:

| File | Vai trò | Kích thước khuyến nghị |
|---|---|---|
| `public/av.webp` | Avatar chính | 128×128 px trở lên |
| `public/aqua.gif` | Khung avatar (decoration) | 178×178 px |
| `public/banner.webp` | Banner phía trên card | ~600×200 px |
| `public/bg.webp` | Background desktop (blurred) | 1920×1080 px |
| `public/bg_mobile.webp` | Background mobile | 750×1334 px |

Nếu muốn đổi đường dẫn file, sửa thuộc tính `src` tương ứng trong `index.html`. Ví dụ đổi avatar:

```html
<img class="avatar-image" id="avatar-image" src="./public/av.webp" ... />
```

---

## Badges

Badges nằm trong `div.badges` → `div.badges-right` trong `index.html`. Mỗi badge là một `<span class="tooltip">` chứa `<img>`.

**Cấu trúc một badge:**
```html
<span class="tooltip" tabindex="0" role="img" aria-label="Tên badge">
  <img alt="" aria-hidden="true" src="./public/badges/ten-badge.svg" width="22" height="22" />
</span>
```

- `aria-label` là nội dung tooltip khi hover
- File SVG nằm trong `public/badges/`
- Badge có sẵn: `hypesquad-brilliance.svg`, `active-developer.svg`, `nitro.svg`, `legacy-username.svg`, `discord-partner.svg`, `discord-staff.svg`, `boost-1-month.svg` ... `boost-24-month.svg`

**Thêm badge mới:**
1. Đặt file SVG vào `public/badges/`
2. Thêm `<span class="tooltip">` vào `div.badges-right`

**Xóa badge:** Xóa dòng `<span class="tooltip">` tương ứng.

---

## Roles

Roles nằm trong `div.roles-body` trong `section.roles-section`.

**Cấu trúc một role:**
```html
<span class="rol [class-màu]">
  <i class="fas fa-circle" aria-hidden="true"></i>
  <span>Tên role</span>
</span>
```

**Class màu có sẵn:**

| Class | Token CSS | Màu hiển thị |
|---|---|---|
| `rosepink` | `--role-rose` (`#cf48c9`) | Hồng tím |
| `softpink` | `--role-soft` (`#c76587`) | Hồng đậm |
| `green` | `--role-green` (`#1ed760`) | Xanh lá |
| `blue` | `--role-blue` (`#00aff4`) | Xanh dương |

**Thêm role mới:**
```html
<span class="rol green">
  <i class="fas fa-circle" aria-hidden="true"></i>
  <span>Tên role</span>
</span>
```

**Thêm màu role mới:** Trong `styles/style.css`, khai báo class mới:
```css
.ten-mau-moi { --dot: #mã-hex; }
.ten-mau-moi i { color: #mã-hex; }
```

---

## Social links (Connections)

Connections nằm trong `div.socials` bên trong `section.connections-section`. Các link chia thành 2 cột (`div.column`).

**Cấu trúc một link:**
```html
<a class="platform" href="https://..." rel="noreferrer noopener" target="_blank">
  <img class="platform-icon" alt="" aria-hidden="true" src="./public/platforms/ten-platform.svg" width="22" height="22" />
  <span class="text-base platform-username">Tên hiển thị</span>
  <img alt="" aria-hidden="true" src="./public/icons/link.svg" class="connect" width="14" height="14" />
</a>
```

**Platform icons có sẵn trong `public/platforms/`:**

| Nền tảng | File |
|---|---|
| Discord | `discord.svg` |
| Steam | `steam.svg` |
| GitHub | `github.svg` |
| TikTok | `tiktok.svg` |
| Twitch | `twitch.svg` |
| Twitter/X | `twitter.svg` |
| YouTube | `youtube.svg` |
| Spotify | `spotify.svg` |
| Reddit | `reddit.svg` |
| Facebook | `facebook.svg` |
| PlayStation | `playstation.svg` |
| Xbox | `xbox.svg` |
| Epic Games | `epicgames.svg` |
| Battle.net | `battlenet.svg` |
| Riot Games | `riotgames.svg` |

**Thêm link mới:**
1. Đặt file SVG icon vào `public/platforms/`
2. Thêm thẻ `<a class="platform">` vào `div.column` tương ứng trong `index.html`
3. Sửa `href`, tên hiển thị, và đường dẫn icon

**Bố cục 2 cột:** Các link trong `div.socials` chia đều vào 2 `div.column`. Mỗi cột chứa một danh sách dọc. Trên mobile (`<=640px`), grid chuyển thành 1 cột.

---

## Design tokens

Tất cả design tokens nằm trong `styles/style.css`, khai báo trong `:root`. Đây là semantic tokens — bề mặt tuỳ chỉnh chính. Một số giá trị literal (ví dụ tooltip bg `#0a0c10`, role colors) vẫn tồn tại có chủ đích.

### Surface tokens (nền tối nhiều lớp)

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--surface-base` | `#0b0d10` | Nền trang (body) |
| `--surface-card` | `#16191f` | Nền card chính |
| `--surface-elevated` | `#1f232b` | Nền nổi lên (banner, role pill, connection tile) |
| `--surface-overlay` | `#2a2f3a` | Nền overlay khi hover |
| `--surface-input` | `#0f1115` | Nền input |
| `--surface-glass` | `rgba(22, 25, 31, 0.72)` | Nền glassmorphism (playlist popup) |

### Accent tokens (Genshin aqua, không phải Discord Blurple)

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--accent-50` | `#e6faf9` | Aqua rất nhạt |
| `--accent-200` | `#9aebe6` | Aqua nhạt |
| `--accent-300` | `#6fdcd5` | Aqua chính (hover, highlight) |
| `--accent-400` | `#4ccac1` | Aqua ring, focus outline |
| `--accent-500` | `#2eb0a6` | Aqua đậm |
| `--accent-glow` | `rgba(76, 202, 193, 0.42)` | Đổ bóng phát sáng |
| `--accent-glow-soft` | `rgba(76, 202, 193, 0.18)` | Đổ bóng nhẹ |

### Text tokens

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--text-primary` | `#ecedee` | Tên, tiêu đề |
| `--text-secondary` | `#b3b8c2` | Nội dung body |
| `--text-muted` | `#9fa8b2` | Username, pronouns, label phụ |
| `--text-faint` | `#5b6068` | Placeholder |

### Typography

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--font-display` | `"Cormorant Garamond", serif` | Display name |
| `--font-body` | `"Onest", system-ui, sans-serif` | Body text, username, labels |

Để đổi font, thay URL Google Fonts trong `<link>` ở `<head>` và cập nhật giá trị token trong `:root`.

### Spacing (base 4px)

| Token | Giá trị |
|---|---|
| `--space-1` | 4px |
| `--space-2` | 8px |
| `--space-3` | 12px |
| `--space-4` | 16px |
| `--space-5` | 20px |
| `--space-6` | 24px |
| `--space-7` | 32px |
| `--space-8` | 48px |

### Border radius

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--radius-card` | 14px | Card, banner, playlist popup |
| `--radius-soft` | 8px | Connection tiles |
| `--radius-inner` | 6px | Tooltip, input |
| `--radius-pill` | 999px | Badge row, role pills, status ring |

### Status colors

| Token | Giá trị | Trạng thái |
|---|---|---|
| `--status-online` | `#3ec96a` | Online |
| `--status-idle` | `#f5a623` | Idle / AFK |
| `--status-dnd` | `#ef4f56` | Do Not Disturb |
| `--status-offline` | `#7a8290` | Offline |
| `--status-streaming` | `#b08cf0` | Streaming |

Màu status ring tự động đổi dựa trên tên file SVG trong `#status-image` (nhờ CSS `:has()`).

### Đổi màu tổng thể

Muốn chuyển từ aqua sang màu khác, thay toàn bộ nhóm `--accent-*` trong `:root`:
```css
:root {
  --accent-50: #e6f0ff;
  --accent-200: #99c2ff;
  --accent-300: #66a3ff;
  --accent-400: #3385ff;
  --accent-500: #0066ff;
  --accent-600: #0052cc;
  --accent-glow: rgba(51, 133, 255, 0.42);
  --accent-glow-soft: rgba(51, 133, 255, 0.18);
  --accent-glow-faint: rgba(51, 133, 255, 0.08);
  --border-accent: rgba(51, 133, 255, 0.55);
}
```

### Hologram + card background tokens

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--holo-max` | `1` | Hệ số cường độ chung của hiệu ứng Holo |
| `--holo-foil-opacity` | `calc(0.18 * var(--holo-max))` | Lớp foil conic |
| `--holo-sheen-opacity` | `calc(0.5 * var(--holo-max))` | Lớp sheen chéo |
| `--holo-spot-opacity` | `calc(0.75 * var(--holo-max))` | Spotlight theo chuột |
| `--card-bg-image` | `url("../public/bg.webp")` | Ảnh nền riêng của card |
| `--card-bg-opacity` | `0.22` | Độ hiện của ảnh nền card |
| `--card-bg-blur` | `2px` | Blur ảnh nền card |
| `--card-bg-scale` | `1.06` | Phóng nhẹ để tránh viền blur |
| `--tile-accent` | `var(--accent-400)` | Viền/glow tile, override bởi `data-accent` |
| `--tile-glow` | `rgba(76, 202, 193, 0.22)` | Spotlight nền tile |

Accent riêng cho tile: `data-accent="steam"` (`#66c0f4`), `data-accent="tiktok"` (`#ff4d8d`), `data-accent="github"` (`#d7e2ea`).

Đổi ảnh nền card mà không đổi ảnh nền trang: sửa `--card-bg-image`, hoặc override trên `.card-media` trong media query mobile.

---

## Hologram card

Card dùng wrapper `.card-stage` để giữ animation `cardIn`; `.profile-card` không nghiêng. Chỉ các tile Connection nghiêng cục bộ theo con trỏ.

Thứ tự lớp từ dưới lên:

1. `.card-media` — ảnh nền riêng, opacity/blur theo token.
2. `.card-scrim` — gradient tối giữ tương phản chữ.
3. `.banner` — ảnh banner (z-index 2).
4. `.card` — nội dung, nền trong suốt (z-index 3).
5. `.identity` — avatar/tên (z-index 4).
6. `.card-rim` — viền 1px chỉ sáng quanh con trỏ (z-index 5).
7. `.holo-foil`, `.holo-sheen`, `.holo-spot`, `.holo-canvas` — lớp additive bên trong `.card`.

`scripts/holo.js` cung cấp module sâu `HoloCard.init(root) -> { destroy }`:

- Nghiêng card tối đa `±1.7deg` theo vị trí trỏ, có lerp và một vòng `requestAnimationFrame`.
- Di chuyển spotlight, sheen và viền rim bằng custom property.
- Highlight tile theo `data-accent`, thêm ripple khi pointer-down.
- Tự tắt khi `prefers-reduced-motion: reduce` hoặc pointer thô (touch).
- Chỉ ghi `transform`/`opacity`; `will-change` chỉ bật khi hover.

### Holo Max (tuỳ chọn, mặc định tắt)

Đổi thuộc tính trên `.card-stage` trong `index.html`:

```html
<div class="card-stage" data-holo data-holo-c="max">
```

`scripts/holo-max.js` chỉ chạy khi flag là `max`; mặc định `off` nên không tạo vòng animation hay listener tile. Khi bật:

- Canvas `.holo-canvas` vẽ 24 hạt bụi additive, tạm dừng khi tab ẩn.
- Tile Connection nghiêng nhẹ `±8deg` theo con trỏ qua `--tile-rx` / `--tile-ry`; card profile đứng yên.
- Vẫn tôn trọng reduced motion và pointer thô; CSS ẩn canvas/spot/sheen.

Tắt lại bằng `data-holo-c="off"` — không cần sửa JS.

---

## Responsive breakpoints

CSS dùng 3 breakpoint qua media query:

| Breakpoint | Điều kiện | Thay đổi chính |
|---|---|---|
| Mobile | `max-width: 640px` | Background trang đổi sang `bg_mobile.webp`, card full-width, avatar 104px, social links 1 cột, banner 150px; ảnh nền card dùng `bg_mobile.webp` mờ hơn, ẩn spotlight/sheen/canvas Holo |
| Tablet | `641px - 900px` | Card width `clamp(420px, 88vw, 560px)`, banner 180px, social links 2 cột |
| Desktop | `> 900px` | Card max-width 600px, banner 200px, avatar 128px |

Ngoài ra còn có:
- `prefers-reduced-motion: reduce` — tắt animation/transition, giữ card profile phẳng, ẩn spotlight/sheen/rim/canvas; tilt tile Connection vẫn theo con trỏ
- `prefers-reduced-transparency: reduce` — bỏ backdrop-filter, dùng nền opaque, ẩn ảnh nền card và foil
- Pointer thô (touch) — `holo.js` và `holo-max.js` không khởi tạo; ripple/tilt chỉ dành cho chuột

---

## Music player

Music player nằm cuối card, trong `section.music-player`. Phát nhạc từ file local trong `public/musics/`.

### Tính năng

- Play / Pause
- Previous / Next track
- Seek (click vào thanh progress)
- Volume slider
- Repeat one (bấm nút retweet, hiển thị "1" khi active)
- Playlist popup (bấm nút list, hiện panel ở góc phải dưới)
- Album cover xoay khi đang phát (CSS animation `rotate`)
- Tự động preload thời lượng bài hát

### Cấu hình bài hát

**File:** `scripts/music.js` — mảng `songsList` ở đầu file

```js
const songsList = [
    {
        name: "Tên bài hát",
        artist: "Tên nghệ sĩ",
        src: "./public/musics/bai-hat.mp3",
        cover: "./public/musics/anh-bia.png"
    },
    // thêm bài khác ...
];
```

**Thêm bài mới:**
1. Đặt file `.mp3` vào `public/musics/`
2. Đặt ảnh bìa (png/jpg/webp) vào `public/musics/`
3. Thêm object vào mảng `songsList`

**Xóa bài:** Xóa object tương ứng khỏi mảng.

### HTML player

Player controls trong `index.html` nằm trong `section.music-player`:
- `#music-cover` — album cover (div, background-image)
- `#music-title`, `#music-artist` — tên bài và nghệ sĩ
- `#music-play`, `#music-prev`, `#music-next` — nút điều khiển
- `#music-repeat-one` — nút repeat
- `#music-playlist-toggle` — nút mở playlist
- `#music-progress-bar`, `#music-progress-fill` — thanh tiến trình
- `#music-volume-slider` — thanh âm lượng

Playlist popup là `aside.music-playlist#music-playlist`, được render động bởi JavaScript.

---

## Message feature (disabled)

> **CẢNH BÁO BẢO MẬT:** Tính năng message webhook hiện bị **vô hiệu hóa**. Không được đưa webhook URL vào code public. Nếu bạn muốn bật lại, hãy dùng backend proxy, không bao giờ ship webhook URL ra client-side.

**File:** `scripts/message.js`

Hiện tại:
- `scripts/message.js` tồn tại nhưng **không được load** trong `index.html` (không có thẻ `<script>` nào trỏ tới nó)
- `div.chat-container` trong `index.html` có thuộc tính `hidden`
- File chứa placeholder URL rỗng: `const webhookURL = "https://discord.com/api/webhooks/";`

Nếu bạn muốn bật tính năng này cho mục đích local:
1. Tạo webhook trong Discord Server Settings → Integrations → Webhooks
2. Thay URL trong `scripts/message.js`
3. Bỏ thuộc tính `hidden` khỏi `div.chat-container`
4. Thêm `<script src="./scripts/message.js"></script>` vào `index.html`
5. **KHÔNG deploy lên public repository với webhook URL**

---

## Chạy project

### VS Code Live Server

1. Cài extension "Live Server" trong VS Code
2. Click chuột phải vào `index.html` → "Open with Live Server"

### Python

```bash
python -m http.server 8000
```

Mở `http://localhost:8000`

### GitHub Pages

1. Push code lên GitHub repository
2. Settings → Pages → chọn branch `main`
3. Truy cập `https://<username>.github.io/<repo>`

---

## Testing

Không có build system; test dùng Node test-runner có sẵn (Node 18+):

```bash
node --test tests/holo.test.cjs tests/holo-max.test.cjs tests/static.test.cjs
```

- `holo.test.cjs` — interface `HoloCard.init`, reduced motion/pointer thô, spotlight, tile highlight, ripple, `destroy`
- `holo-max.test.cjs` — flag off/max, canvas sizing, particle loop, tile tilt, reduced motion
- `static.test.cjs` — markup/layer/script/token assertions + `node --check` cho hai module Holo

Kiểm tra thủ công: hover góc card, hover tile, bật `data-holo-c="max"`, mobile 390px, `prefers-reduced-motion`, và không có lỗi console.

---

## Credits

- Layout dựa trên [Domin-MND / profile-card (classic)](https://github.com/Domin-MND/profile-card/tree/classic)
- Trạng thái live qua [Lanyard API](https://github.com/Phineas/lanyard) bởi [Phineas](https://github.com/Phineas)
- Font: [Cormorant Garamond](https://fonts.google.com/specimen/Cormorant+Garamond) + [Onest](https://fonts.google.com/specimen/Onest) (Google Fonts)
- Icons: [Font Awesome 5.7.0](https://fontawesome.com/)
- License: [MIT](./LICENSE)
