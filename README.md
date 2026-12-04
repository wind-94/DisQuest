<div align="center">
  <img src="src-tauri/icons/128x128@2x.png" width="92" height="92" alt="DisQuest Logo" />
  <h1>DisQuest</h1>
  <p>
    <strong>Complete Discord Quests without downloading or installing full games.</strong><br />
    A lightweight, 100% portable Windows desktop app built with Tauri v2, Svelte 5, and Rust.
  </p>

  <p>
    <a href="https://github.com/wind-94/DisQuest/releases/latest"><strong>Download Latest Release</strong></a>
    &nbsp;·&nbsp;
    <a href="#quick-start">Quick Start</a>
    &nbsp;·&nbsp;
    <a href="#how-it-works">How It Works</a>
    &nbsp;·&nbsp;
    <a href="#controls--shortcuts">Controls</a>
    &nbsp;·&nbsp;
    <a href="#building-from-source">Build</a>
    &nbsp;·&nbsp;
    <a href="#faq">FAQ</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Platform-Windows%2010%20%2F%2011-0078D4?style=flat-square" alt="Windows 10/11" />
    <img src="https://img.shields.io/badge/Portable-100%25%20Self--Contained-5865F2?style=flat-square" alt="100% Portable" />
    <img src="https://img.shields.io/badge/Stack-Tauri%20v2%20%C2%B7%20Svelte%205%20%C2%B7%20Rust-1E293B?style=flat-square" alt="Tauri v2 Svelte 5 Rust" />
    <a href="https://github.com/wind-94/DisQuest/releases"><img src="https://img.shields.io/github/v/release/wind-94/DisQuest?style=flat-square&color=22C55E&label=Release" alt="GitHub Release" /></a>
  </p>
</div>

---

## Highlights

| Feature | What It Does |
| :--- | :--- |
| **Live Game Catalog** | Syncs Discord's official `applications/detectable` and `non-games/detectable` endpoints automatically every 12 hours, with manual refresh and last-updated timestamp. |
| **Zero Extra Disk Waste** | Hard-links a single tiny Win32 dummy window (`runner.exe`) for each launched game using virtually zero extra disk space. |
| **Silent & Invisible** | Dummy windows spawn off-screen (`WS_EX_NOACTIVATE \| WS_EX_TOOLWINDOW`), stay hidden from **Alt+Tab** and the taskbar, and consume ~0% idle CPU. |
| **Clean Process Lifecycle** | Windows Job Objects (`JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE`) plus startup and exit sweeps guarantee zero leftover processes or temporary folders. |
| **Persistent Quest Queue** | Queue multiple games and run them **One by One** (`sequential`) or **All at Once** (`parallel`). Queue order, items, and run mode persist across restarts. |
| **Custom Executables** | Add unlisted games with custom relative `.exe` paths and optional Discord App IDs. |
| **100% Portable** | Everything stays inside `data/` next to `DisQuest.exe` — nothing is written to `%APPDATA%`, `%LOCALAPPDATA%`, or the Registry. |

---

## Quick Start

1. Download **`DisQuest-v1.0.0-win64.zip`** from [**Releases**](https://github.com/wind-94/DisQuest/releases).
2. Extract the **`DisQuest`** folder into any user-writable location (for example, `Desktop` or `Documents`).
3. Keep **Discord** running in the background, launch **`DisQuest.exe`**, search for a game (`Ctrl+K`), and click **Start Quest**.

> [!IMPORTANT]
> Do **not** extract DisQuest into `C:\Program Files\`. Because DisQuest stores its portable `data/` directory beside `DisQuest.exe`, Windows restricts non-admin writes inside Program Files.

> [!NOTE]
> Because `DisQuest.exe` is unsigned, Windows SmartScreen may show *"Windows protected your PC"* on first launch. Click **More info → Run anyway**, or build it from source below.

---

## How It Works

```mermaid
flowchart LR
    API["Discord Detectable APIs"] -->|12h sync + cache| Catalog["data/catalog.json"]
    UI["DisQuest UI (Svelte 5)"] -->|Start Quest / Queue| Backend["Rust Runner (Tauri v2)"]
    Catalog --> UI
    Backend -->|Hard-link runner.exe| Temp["data/games/{id}/{exe}"]
    Temp -->|OS Process Detection| Discord["Discord Desktop Client"]
```

1. **Catalog Sync:** Fetches and indexes Windows-compatible entries from Discord's detectable endpoints in `data/catalog.json`.
2. **Dummy Runner:** Materializes a hard-linked copy of `data/runner.exe` at the game's expected executable path inside `data/games/` and assigns it to a Windows Job Object.
3. **Pure Process Detection:** Discord detects the running executable via standard OS process scanning and counts Quest time without modifying Discord files or touching your account token.

---

## Controls & Shortcuts

### Keyboard Shortcuts
| Key | Action |
| :--- | :--- |
| `Ctrl+K` / `Cmd+K` | Focus the game search bar |
| `↑` / `↓` | Navigate search results |
| `Enter` | Add highlighted game to your list |
| `Esc` | Clear search / close dropdown or modal |

### Duration & Settings
- **Duration Presets:** `16m 30s` (default for 15-minute quests), `30m`, `Infinite`, or `Custom` (`1–240` min).
- **Queue Modes:** **One by One** (`sequential`) or **All at Once** (`parallel`). Already-running games stay active while remaining queued items run according to the selected mode.
- **Settings Options:**
  - **Auto-clean temporary executables** — deletes generated `data/games/<id>/` folders on stop/exit.
  - **Auto-check Discord client status** — periodically checks if Discord (`discord.exe`, `discordptb.exe`, `discordcanary.exe`, `discorddevelopment.exe`) is running.
  - **Local Discord RPC (IPC)** — off by default for pure OS process detection; toggle on if you also want `SET_ACTIVITY` sent over `discord-ipc-0`.

---

## Portable Folder Layout

Running `DisQuest.exe` creates a single clean `data/` folder right beside it:

```text
DisQuest/
├── DisQuest.exe          # Standalone application
└── data/
    ├── catalog.json      # Cached Discord games & apps index
    ├── runner.exe        # Lightweight dummy executable template
    ├── games/            # Temporary folders for active sessions (auto-cleaned)
    └── webview/          # Portable WebView2 profile, settings, and queue
```

---

## Building from Source

### Prerequisites
- **Windows 10 / 11** (Microsoft Edge WebView2 Runtime — pre-installed on modern Windows)
- **Node.js** 18+
- **Rust toolchain** + **Visual Studio C++ Build Tools** (MSVC)

### Commands

```powershell
# 1. Install frontend dependencies
npm install

# 2. Run in development mode (uses workspace portable_data/)
npm run tauri dev

# 3. Type-check Svelte & TypeScript
npm run check

# 4. Build release binary and package portable zip into release/
npm run export
```

<details>
<summary>Rebuilding the embedded Win32 dummy runner (<code>runner-win/</code>)</summary>

If you modify `runner-win/src/main.rs`, recompile it and update the embedded asset before building `DisQuest`:

```powershell
cargo build --release --manifest-path runner-win\Cargo.toml
Copy-Item -Force runner-win\target\release\runner-win.exe src-tauri\assets\runner-win.exe
```

</details>

<details>
<summary>Project Structure</summary>

```text
DisQuest/
├── src/                  # Svelte 5 runes, TypeScript state, and modular UI components
│   ├── components/       # Layout, home, queue, settings, modals, and UI primitives
│   ├── state/            # Reactive Svelte 5 state modules
│   ├── services/         # Typed Tauri IPC & window helpers
│   └── styles/           # Design tokens & base CSS
├── src-tauri/            # Tauri v2 Rust backend
│   ├── assets/           # Embedded runner-win.exe binary
│   ├── icons/            # Desktop & taskbar icons
│   └── src/
│       ├── commands/     # Tauri IPC handlers
│       ├── models/       # Serialized DTO structs
│       └── services/     # Catalog, runner, Discord snapshot, portable paths, IPC
├── runner-win/           # Minimal native Win32 dummy window binary
└── scripts/              # Portable release packaging script (export-portable.ps1)
```

</details>

---

## FAQ

<details>
<summary><strong>Do I need to update DisQuest when Discord adds new Quest games?</strong></summary>

No. DisQuest automatically checks Discord's live detectable API endpoints whenever your local `data/catalog.json` is missing or older than 12 hours (or whenever you click **Refresh**). For brand-new games not yet indexed by Discord, you can add them manually with **Custom Exe**.

</details>

<details>
<summary><strong>Why is Local Discord RPC (IPC) disabled by default?</strong></summary>

Discord Quests track playtime from local running game executables, not standalone Rich Presence pings. Leaving IPC off keeps detection 100% pure OS process based, while keeping the toggle available in Settings if you ever want `SET_ACTIVITY` as well.

</details>

<details>
<summary><strong>Does DisQuest leave files in AppData or the Windows Registry?</strong></summary>

No. Everything — including WebView2 storage, saved settings, `My Games`, Queue, catalog cache, and temporary dummy runners — is kept strictly inside `data/` next to `DisQuest.exe`. Deleting the `DisQuest` folder removes it completely.

</details>

---

## Disclaimer

DisQuest only simulates a local Windows game process on your machine. It does not inject into Discord, modify Discord client files, or access your Discord account token. Use responsibly in accordance with Discord's Terms of Service.
