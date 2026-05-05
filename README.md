<div align="center">

<img src="assets/logo.png" width="110" alt="Cinexa logo" />

# Cinexa

**Free, open-source IPTV player for Windows.**  
Bring your own M3U playlist — no subscriptions, no sign-ups, no limits.

[![License: MIT](https://img.shields.io/badge/License-MIT-e50914.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%2F11-0078D4?logo=windows&logoColor=white)](https://github.com/xAcQo/cinexa/releases)
[![Electron](https://img.shields.io/badge/Electron-28-2C2C32?logo=electron&logoColor=9FEAF9)](https://electronjs.org)
[![React](https://img.shields.io/badge/React-18-20232A?logo=react&logoColor=61DAFB)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-007ACC?logo=typescript&logoColor=white)](https://typescriptlang.org)
[![hls.js](https://img.shields.io/badge/hls.js-1.6-orange)](https://github.com/video-dev/hls.js)

[**Download**](#-installation) · [**Features**](#-features) · [**Build from Source**](#-build-from-source) · [**Tech Stack**](#-tech-stack)

</div>

---

## Overview

Cinexa is a dark-themed, Netflix-inspired desktop IPTV player for Windows. Connect any Xtream Codes or standard M3U playlist and instantly access live TV, movies, and series — all in one place with no subscription required.

> **Requirements:** You need your own IPTV subscription with an M3U playlist URL. Cinexa is a player only — it does not provide or include any streams.

---

## Features

<table>
<tr>
<td valign="top" width="50%">

### 📺 Live TV
- Channel list with collapsible category groups
- **EPG guide** — "Now / Next" strip + full programme grid
- **Favorites** and **Watch History** sidebar tabs
- Number-key channel jump (0–9, like a real remote)
- **Channel scheduler** — auto-tune to a channel at a set time
- Sleep timer (15, 30, 45, 60, 90, 120 min)
- Keyboard shortcuts: `Space` pause · `M` mute · `F` fullscreen · `←/→` prev/next channel

</td>
<td valign="top" width="50%">

### 🎬 Movies & Series
- Netflix-style **poster grid** with hover play animation
- **Rich metadata** fetched per-title: plot, cast, director, star rating, runtime, year
- Per-movie **detail modal** before playing (like Netflix)
- Series browser: season tabs, episode list, thumbnails, episode descriptions
- Genre filter chips + live search

</td>
</tr>
<tr>
<td valign="top" width="50%">

### ⚙️ Player
- HLS playback via **hls.js** — no external codec or player required
- Automatic fallback to direct stream if HLS unavailable
- **Audio track selector** for multi-language streams
- **Aspect ratio** cycling — Contain / Cover / Fill
- **Picture-in-Picture** mode
- Live **bitrate display** (Kbps / Mbps)
- **Stream recording** — captures to WebM via MediaRecorder

</td>
<td valign="top" width="50%">

### 🔒 Privacy & More
- **Parental PIN lock** for adult content categories
- **Multiple playlists** — add and switch without re-entering credentials
- All data stored locally — no cloud, no telemetry, no analytics
- Persistent settings: volume, last channel, favorites, PIN
- Packaged as a standard **NSIS Windows installer**

</td>
</tr>
</table>

---

## Screenshots

| Live TV | Movies |
|---|---|
| ![Live TV](assets/screenshots/live-tv.png) | ![Movies](assets/screenshots/movies.png) |

<p align="center">
  <img src="assets/screenshots/setup.png" width="420" alt="Setup screen" />
</p>

---

## Installation

### Download (Recommended)

1. Go to the [**Releases**](https://github.com/xAcQo/cinexa/releases) page
2. Download `Cinexa-Setup-x.x.x.exe`
3. Run the installer — no admin rights needed for a user-level install
4. Launch Cinexa, enter your M3U URL and credentials, and start watching

### System Requirements

| | Minimum |
|---|---|
| OS | Windows 10 (64-bit) or Windows 11 |
| RAM | 200 MB |
| Storage | 150 MB |
| Network | Required for streaming |

---

## Build from Source

### Prerequisites

- [Node.js](https://nodejs.org) 18 or later
- npm 9 or later

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/xAcQo/cinexa.git
cd cinexa

# 2. Install dependencies
npm install

# 3. Start in development mode (hot-reload)
npm run dev

# 4. Type-check
npm run typecheck

# 5. Build the Windows installer
npm run build
# → release/Cinexa Setup x.x.x.exe
```

### Project Structure

```
src/
├── main/               # Electron main process
│   ├── index.ts        # App entry, BrowserWindow setup
│   ├── ipc-handlers.ts # All IPC channel registrations
│   ├── m3u-parser.ts   # M3U/M3U8 playlist parser
│   ├── epg-parser.ts   # XMLTV EPG XML parser
│   ├── series-info.ts  # Xtream Codes series detail API
│   ├── vod-info.ts     # Xtream Codes VOD metadata API
│   └── store.ts        # electron-store schema
├── preload/            # Context bridge (main ↔ renderer)
└── renderer/           # React UI
    ├── views/          # Main, Setup, VOD
    └── components/     # Player, Sidebar, EPG, Series, VOD
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| App shell | [Electron 28](https://electronjs.org) |
| UI framework | [React 18](https://react.dev) + [TypeScript 5](https://typescriptlang.org) |
| Styling | [Tailwind CSS v3](https://tailwindcss.com) — Netflix-dark design system |
| Video playback | [hls.js 1.6](https://github.com/video-dev/hls.js) |
| State management | [Zustand 4](https://zustand-demo.pmnd.rs) |
| Persistence | [electron-store 8](https://github.com/sindresorhus/electron-store) |
| Virtual lists | [react-window](https://github.com/bvaughn/react-window) |
| EPG parsing | [fast-xml-parser 4](https://github.com/NaturalIntelligence/fast-xml-parser) |
| Packaging | [electron-builder 24](https://www.electron.build) — NSIS installer |

---

## License

[MIT](LICENSE) © [xAcQo](https://github.com/xAcQo)

---

<div align="center">
  <sub>Made with ❤️ — free forever</sub>
</div>
