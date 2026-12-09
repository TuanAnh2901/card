# Discord × Genshin Profile Card

<img src="./preview.png" alt="Profile card preview" width="100%" />

A static Discord-style profile card with a Genshin Impact-inspired color palette. Dark layered surfaces, aqua accents, serif display type, and a spinning music player at the bottom.

Most profile content (avatar, banner, badges, bio, roles, connections) is **static HTML you edit by hand**. A small set of live fields (Discord status, display name, username, custom status) come from the [Lanyard API](https://github.com/Phineas/lanyard) over WebSocket.

## What's live vs. static

| Field | Source |
|---|---|
| Discord status (online / idle / dnd / offline / streaming) | Lanyard WebSocket |
| Display name | Lanyard WebSocket |
| Username | Lanyard WebSocket |
| Custom status text + emoji | Lanyard WebSocket |
| Avatar, avatar decoration, banner | Static files in `public/` |
| Badges | Static HTML in `index.html` |
| About Me, pronouns, flag | Static HTML |
| Roles + colors | Static HTML + CSS classes |
| Social links (connections) | Static HTML |
| Music player | Local audio files in `public/musics/` |

## Features

- **Genshin-inspired aqua palette** with layered dark surface tokens (`--surface-base`, `--surface-card`, `--surface-elevated`)
- **Serif display font** (Cormorant Garamond) for the display name, body font (Onest) everywhere else
- **Live Discord status** with color-matched ring glow (uses CSS `:has()` to tint from the status SVG filename)
- **Custom status** with Discord emoji support
- **Badge row** with tooltips (HypeSquad, Nitro, Active Developer, Legacy Username)
- **Role pills** with colored dot indicators
- **Connection tiles** in a two-column grid (Steam, TikTok, GitHub, ...) with per-network accent glow and pointer ripple
- **Interactive hologram card** with a pointer-driven spotlight, a pointer-lit rim, and additive foil/sheen layers; the profile card itself stays flat
- **Card background image layer** (`public/bg.webp`, mobile swap) with tokenized opacity and blur under an opaque scrim
- **Optional Holo Max mode** behind `data-holo-c="max"`: ambient canvas dust and per-tile tilt, isolated in `scripts/holo-max.js`
- **Built-in music player** with play/pause, prev/next, seek, volume, repeat-one, and a slide-up playlist panel. The album cover spins while playing.
- **Responsive layout** with three breakpoints: mobile (`<=640px`), tablet (`641-900px`), desktop
- **Accessibility**: ARIA labels on interactive elements, keyboard activation for `role="button"` controls, `prefers-reduced-motion` and `prefers-reduced-transparency` support

## Project structure

```
card/
├── index.html                 Main page
├── styles/
│   └── style.css              All design tokens and styles
├── scripts/
│   ├── script.js              Lanyard WebSocket connection
│   ├── sub.js                 Clipboard copy, keyboard helpers, lazy loading
│   ├── music.js               Music player logic + playlist
│   ├── holo.js                Pointer spotlight, rim, tile highlights (Holo B)
│   └── holo-max.js            Optional ambient canvas + tile tilt (Holo C flag)
├── public/
│   ├── av.webp                Avatar image
│   ├── aqua.gif               Avatar decoration overlay
│   ├── banner.webp            Banner image
│   ├── bg.webp                Desktop background
│   ├── bg_mobile.webp         Mobile background
│   ├── mahiro_flex.ico        Favicon
│   ├── badges/                Discord badge SVGs
│   ├── status/                Status indicator SVGs (online, idle, dnd, offline, streaming)
│   ├── platforms/             Social platform SVG icons
│   ├── icons/                 Misc icons (link arrow, flag, poppy emoji)
│   └── musics/                Audio files + cover images for the music player
├── tests/                     Node test-runner checks for holo modules + static markup
├── preview.png                Screenshot used in this README
├── LICENSE                    MIT License
└── README.md
```

## Getting started

### 1. Set your Discord User ID

Open `scripts/script.js` and change the first line:

```js
const userID = "YOUR_DISCORD_ID";
```

To find your ID: Discord Settings → Advanced → turn on Developer Mode, then right-click your username → Copy User ID.

### 2. Join the Lanyard server

The Lanyard bot must be in a mutual server with you to read your presence. Join here: https://discord.gg/lanyard

### 3. Edit your profile content

Open `index.html` and update:

- **Display name**: `<h1 class="display-name">` 
- **Username button**: `<button class="id username" id="textToCopy">`
- **Pronouns**: `<p class="pronouns">`
- **About Me**: inside `<p class="about-me">`
- **Roles**: add or remove `<span class="rol [color]">` elements
- **Connections**: add or remove `<a class="platform">` links
- **Badges**: add or remove `<span class="tooltip">` badge entries

### 4. Swap your images

Replace files in `public/`:

| File | Purpose | Recommended size |
|---|---|---|
| `av.webp` | Avatar | 128×128 px or larger |
| `aqua.gif` | Avatar decoration | 178×178 px |
| `banner.webp` | Banner | ~600×200 px |
| `bg.webp` | Desktop background | 1920×1080 px |
| `bg_mobile.webp` | Mobile background | 750×1334 px |

### 5. Customize music

Edit the `songsList` array at the top of `scripts/music.js`:

```js
const songsList = [
    {
        name: "Song Title",
        artist: "Artist Name",
        src: "./public/musics/your-song.mp3",
        cover: "./public/musics/your-cover.png"
    },
    // add more entries ...
];
```

Place your `.mp3` files and cover images in `public/musics/`.

### 6. Serve locally

**VS Code Live Server:**
Right-click `index.html` → "Open with Live Server"

**Python:**
```bash
python -m http.server 8000
```
Then open `http://localhost:8000`

**GitHub Pages:**
Push to a repository, go to Settings → Pages, select the `main` branch, and visit `https://<username>.github.io/<repo>`.

## Upstream credit

- Card layout based on [Domin-MND / profile-card (classic)](https://github.com/Domin-MND/profile-card/tree/classic)
- Live status via [Lanyard API](https://github.com/Phineas/lanyard) by [Phineas](https://github.com/Phineas)

## License

[MIT](./LICENSE)
