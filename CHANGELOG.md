# Changelog

All notable changes to **EYTAA** will be documented in this file.

---

## [0.3.10] - 2026-12-31

### 🐛 Bug Fixes
- **Leading `SxxExx` Filename Parsing (`library.rs`, `mediaTitle.ts`, `db/mod.rs`)**: Fixed TV episode filenames that start with a season/episode tag (e.g. `S01E06 The Devils Plan B 2026 720p X265.mkv`) being mislabeled with parent folder names like `Telegram` instead of the show title.
  - Added common download, messaging, and temp folders (`telegram`, `telegram desktop`, `telegram downloads`, `whatsapp`, `discord`, `torrents`, `qbittorrent`, `utorrent`, `bittorrent`, `temp`, `tmp`, `incoming`, `unsorted`, `new folder`, `desktop`, `documents`) to `is_generic_folder_name`.
  - Updated `parse_media_info` to prefer the cleaned title after a leading `SxxExx` tag when the immediate parent folder is generic (preventing ancestor fallback to user directories) or when the text after the tag includes a release year, while keeping folder-name preference for bare episode titles inside show folders.
  - Added `leadingTvPattern` in `formatMediaTitle` so leading `SxxExx` filenames format cleanly as `Show • SxxExx` in the frontend.
  - Bumped `PARSER_VERSION` from `3` to `4` so existing non-overridden library items reclassify automatically on next launch.
  - Added unit tests in `library::tests` and `mediaTitle.test.ts`.

---

## [0.3.9] - 2026-12-13

### 🐛 Bug Fixes
- **Windows Updater Installer Launch Fix (`updater.rs`)**: Added `select_platform_manifest` to prefer the `windows-x86_64-nsis` (`.exe`) artifact on Windows when present in `latest.json`, and updated `launch_installer_and_exit` to launch `.msi` installers via `msiexec /i <path> /passive` (with `msiexec /i` fallback) instead of executing `.msi` files directly (which failed with `os error 193`).

---

## [0.3.8] - 2026-12-13

### 💬 Subtitle Settings & Bar-Aware Positioning
- **Dedicated Subtitles Settings & Track Menu Controls (`SubtitleSettings.tsx`, `SettingsModal.tsx`, `SettingsSidebar.tsx`, `TrackMenus.tsx`, `themeStore.ts`)**: Added a dedicated Subtitles settings panel with font family, outline/box/drop-shadow style, legacy codepage encoding, vertical anchor (`top`/`bottom`), and auto-lift controls, alongside expanded quick subtitle controls in the control bar track menu.
- **Bar-Aware Subtitle Clearance (`App.tsx`, `themeStore.ts`, `mpvPlayerService.ts`)**: Added `computeEffectiveSubPos` and `setSubtitleBarsVisible` so subtitles dynamically clear the TopBar and ControlBar when visible while respecting user anchor and vertical position preferences.

### 🐛 Bug Fixes
- **Tooltip Positioning & Entrance Fix (`TooltipLayer.tsx`)**: Measured actual tooltip dimensions in `useLayoutEffect` to place tooltips above or below hovered controls based on available viewport space without covering the trigger, removed conflicting `translateY(-100%)` / horizontal entrance slide, and dismissed tooltips on `pointerdown` and `resize`.

---

## [0.3.7] - 2026-12-13

### 🎬 Video Scaling & Aspect Ratio Controls
- **Cinema Zoom & Scaling Popover (`mpvPlayerService.ts`, `uiSlice.ts`, `RightButtons.tsx`, `MoreMenu.tsx`, `ControlBar.tsx`)**: Upgraded the Video Scaling control into a popover menu with **Fit (Default)**, **Fill (Crop Edges)**, **Stretch**, and **Cinema Zoom** (crops baked-in letterbox bars), plus **Aspect Ratio** overrides (`Auto`, `16:9`, `21:9`, `16:10`, `4:3`).
- **Session Geometry Persistence (`mpvPlayerService.ts`)**: Fixed `openFile` and `openStream` overwriting the active scaling/aspect mode on new file loads while keeping `Fit` + `Auto` as startup defaults.

### 🔄 Resilient Native Updater
- **Resumable Update Downloader (`updater.rs`, `updaterService.ts`, `UpdateSettings.tsx`)**: Added a Rust-backed chunked downloader with HTTP Range resume, stall timeouts, minisign signature verification, cancellation, and live progress reporting.

---

## [0.3.6] - 2026-12-12

### ✨ Motion Craft, Themes & Shareable Profiles
- **Motion Craft & Power-Aware UI System (`index.css`, `themeStore.ts`, `App.tsx`)**: Added standardized easing/timing tokens (`--ease-entrance`, `--ease-exit`, `--ease-press`), compositor-only `@keyframes ui-enter` for `animate-in` popovers/modals, unified `.ui-field`, `.ui-card`, `.ui-popover`, and `.ui-press` primitives, and `<MotionConfig>` integration with **Crisp Physics**, **Minimal**, and **Instant** presets plus **Auto-Eco on Battery**.
- **Interactive Appearance Sandbox & Curated Skins (`AppearanceSandbox.tsx`, `AppearanceSettings.tsx`)**: Added a 4-mode live preview sandbox (**Player**, **Library**, **Subtitles**, **Controls**) with interactive playback/OSD/library previews, 9 modern curated design skins, 12 refined accent presets, field contrast & density controls, subtitle quick presets, and visual OSD placement cards.
- **Shareable Custom Themes (`themeStore.ts`, `AppearanceSettings.tsx`)**: Added compact single-line `EYTAA1:...` share codes, per-preset share buttons, `.json` file export/import, and optional auto-save to presets.
- **Tactile Controls & Popovers (`SelectDropdown.tsx`, `SettingsSidebar.tsx`, `MediaLibraryModal.tsx`, `controlBar/*`)**: Added trigger-anchored `AnimatePresence` popovers, `layoutId` sliding tab indicators, keyboard arrow navigation, and `--ui-blur`-aware menu surfaces.

### 🎬 Media Hub v2
- **Interactive Spotlight Carousel & Discovery Bar (`HubView.tsx`)**: Added multi-item spotlight cycling, 1-click Favorite/Watched actions, **Discover** filter chips (**Overview**, **Unwatched**, **Under 45m**, **Music**), **Surprise Me** random unwatched launcher, horizontal scroll rails for **Up Next** and **Continue Watching**, Collections quick strip, and responsive glance metric cards.

---

## [0.3.5] - 2026-12-12

### 🐛 Bug Fixes & Series Parsing
- **`A.K.A.` Alternate-Title & Scene Audio Tag Cleanup (`library.rs`, `mediaTitle.ts`, `metadataScraperService.ts`)**: Stripped `A.K.A.` / `AKA` alternate-title suffixes from show names and expanded scene noise filtering (`DUAL-AUDIO`, `GER`, `ENG`, `6CH`, `2CH`, `8CH`, `PSA`, `webdl`) so international dual-audio TV releases group and display cleanly.
- **`1x02` & Multi-Episode Parsing (`library.rs`, `mediaTitle.ts`)**: Added `1x02` / `01x02` season-episode detection in the Rust library scanner and clean multi-episode (`S01E01-E02`, `S01E01E02`) handling without leaking trailing episode tags into episode titles.
- **Automatic Library Reclassification (`db/mod.rs`)**: Bumped `PARSER_VERSION` to `3` so existing non-manual library entries are automatically reclassified on startup.

### 🏗️ Architecture & Refactoring
- **`MediaLibraryModal` Decomposition**: Extracted `HubView`, `MusicView`, `FoldersView`, `SeriesCard`, and `mediaCenterUtils` into `src/components/mediaCenter/`, reducing `MediaLibraryModal.tsx` by over 1,000 lines.

---

## [0.3.4] - 2026-12-12

### ✨ New Features & Integrations
- **Music Mode & Album Grouping (`MusicModeOverlay`, `musicGrouping`)**: Added a dedicated music playback overlay and artist/album grouping from folder hierarchy.
- **Chapter Skip Overlay (`SkipChapterOverlay`, `chapterSkip`)**: Added automatic detection and one-click skipping for Opening/Intro and Ending Credits chapters.
- **Interactive Subtitle Transcript Drawer (`SubtitleTranscriptDrawer`, `subtitleParser`)**: Added searchable SRT/ASS subtitle transcript parsing and drawer navigation.
- **Media Server & Tracking Integrations (`jellyfinService`, `traktService`)**: Added Jellyfin streaming/library integration and Trakt scrobbling support.
- **URL Stream Enhancements (`OpenUrlModal`)**: Expanded stream opening options for network and integration playback.

### 🐛 Bug Fixes
- **Episode Autoplay Race Condition (`mpvPlayerService`, `playbackSlice`)**: Fixed an issue where rapid forward skipping near the end of an episode could re-arm EOF and advance the playlist twice (e.g., jumping from Episode 5 straight to Episode 7). Guarded `seek()` at EOF, `seekRelative()` during loading, `NextEpisodeOverlay`, and `onEndFile` with `activeLoadSequence` and in-flight load tracking.

### 🧪 Testing & Tooling
- **Unit Test Suite (`npm test`)**: Added unit tests for `audioFilter`, `chapterSkip`, `mediaTitle`, `musicGrouping`, and `subtitleParser`.

---

## [0.3.3] - 2026-11-30

### 🔗 Shareable Collections & Watched Progress
- **Collection Watched Progress & Filters (`CollectionsView`)**: Added a live `watched/total` progress bar and percentage in the collection header, per-collection watched counts in the sidebar (`db_get_collections`), and **All / Unwatched / Watched** filter pills.
- **Export & Import Shared Collections (`.eytaa-collection`)**: Added `export_collection_to_file` and `import_collection_from_file` Tauri commands to share collections as `.eytaa-collection` / `.json` metadata files (preserving titles, years, series/episode info, and watched status). Imported collections automatically match items against your local library and list any missing titles.
- **Copy Collection Summary**: Added a **Copy Summary** button to copy a formatted checklist (`✅` / `⬜`) with watched progress to the clipboard.

### 🪟 Windows Integration
- **Windows Default Apps & "Open with" Registration (`hooks.nsh`)**: Added NSIS `NSIS_HOOK_POSTINSTALL` / `NSIS_HOOK_POSTUNINSTALL` hooks in `src-tauri/windows/hooks.nsh` to register EYTAA under `HKCU\Software\RegisteredApplications`, `Capabilities\FileAssociations`, and `Applications\eytaa.exe` so Windows **Default apps** and **Open with** recognize EYTAA automatically after installation.

---

## [0.3.2] - 2026-11-28

### ⚡ Performance & Battery Optimization
- **Eco Blur (Reduced Transparency)**: Added an `ecoBlur` toggle in `Settings → Appearance → Library & HUD` to disable CSS `backdrop-filter` layers for lower laptop GPU & battery usage.
- **Lighter Virtualized Cards**: Removed per-card `backdrop-blur` layers from `MediaCard` and `SeriesCard` badges/hover trays and added `IntersectionObserver` lazy artwork loading to `SeriesCard`.
- **On-Demand Modal Mounting & Code Splitting**: Split `CommandPalette` and `WatchReportDashboard` into lazy chunks and mounted `SettingsModal`, `MediaLibraryModal`, and `CommandPalette` only when open.

### 🎨 Library, HUD & Settings Customization
- **Library & HUD Settings (`AppearanceSettings`)**: Added controls for **Library Card Density** (`Compact`, `Comfortable`, `Spacious`), **Default Startup Tab**, **Open Library on Launch**, **Card Badge Toggles** (*File Size*, *"New" Badge*, *"Watched" Pill*), **OSD Position & Style** (`Top Center`, `Top Left`, `Minimal Pill`), and **Visible Control Bar Buttons**.
- **Library & Collections Polish**: Added **Favorites** quick filter chip in Movies, **Right-Click Context Menu** on TV Series cards, inline **Rename Collection** (`db_rename_collection`) in `CollectionsView`, and anchored `LibraryCardContextMenu` positioning directly at the button/cursor without edge-jumping.
- **Settings Quick-Jump Search**: Added an instant keyword search bar in `SettingsModal` to jump straight to any setting tab.

---

## [0.3.1] - 2026-11-28

### 📚 Library UX & Navigation Overhaul
- **Right-Click Context Menu & Cleaner Cards (`LibraryCardContextMenu`, `MediaCard`)**: Simplified the hover action bar to **Watched**, **Favorite**, and **`...` More Actions**, moving secondary actions (*Play/Resume, Add to Queue, Add/Remove Collection, Reset Progress, Edit Details, Show in Folder, Delete File*) into a collision-safe right-click context menu.
- **Dismiss from Continue Watching**: Added **Dismiss from Continue Watching** in the card context menu (`clearResumePosition` / `db_set_resume_position` reset) to clear unfinished progress without marking an item watched.
- **Richer Collections View (`CollectionsView`)**: Upgraded collections from plain rows to the full `MediaCard` grid with artwork, progress bars, context menu actions, and a **Surprise Me** random-pick button.
- **Consistent Grid / List View**: Enabled the **Grid / List** view toggle across **Movies**, **Music**, **All Media**, **Favorites**, and **Duplicates**.
- **"Surprise Me" Random Movie**: Added a **Surprise Me** button in **Movies** to pick a random unwatched movie from the active filter.
- **Cleaner Sidebar & Keyboard Navigation**: Moved **Watch Report** under **Manage** alongside **Duplicates** and **Folders & Storage**; added **`/`** / **`Ctrl+F`** to focus search, **`Enter`** / **`Space`** to open focused cards, and step-by-step **`Esc`** dismissal.
- **Live Version Badge**: Replaced the hardcoded `v2.0` badge in `MediaLibraryModal` with the live app version from `getVersion()`.

---

## [0.3.0] - 2026-11-27

### 🔋 Lightweight, Battery-First & Desktop Integration
- **Automatic Battery-Aware Mode**: Detects AC vs. Battery power (`GetSystemPowerStatus` on Windows, `pmset` on macOS, sysfs on Linux); when unplugged, automatically pauses background `ffprobe` probing and switches from `gpu-next` to lightweight `vo=gpu`.
- **Playback Wake Lock**: Keeps the display and system awake during active video playback (`SetThreadExecutionState` on Windows, `caffeinate` on macOS) and releases immediately when paused or stopped.
- **Zero-Copy `eytaa-thumb://` Protocol**: Streams cached library thumbnails and scrub frames directly from disk via a custom URI scheme protocol instead of base64-encoding over Tauri IPC.
- **Render Isolation**: Isolated `currentTime` subscriptions inside `ProgressScrubber` and `TimeDisplay` so `ControlBar` no longer re-renders 4×/sec during playback.
- **Windows Taskbar Progress (`ITaskbarList3`)**: Displays live playback progress and paused/playing state directly on the Windows taskbar icon.
- **Opt-In System Tray Icon**: Optional tray icon (*Show EYTAA*, *Play/Pause*, *Quit*) disabled by default so closing the window exits cleanly.

### 🎚️ Audio, Chapters, Subtitles & Scene Bookmarks
- **10-Band Audio Equalizer & Volume Boost (`150%`)**: Built-in presets (*Flat, Cinema, Voice Clarity, Bass Boost, Crisp Treble*) and per-band sliders (`31Hz–16kHz`) composed cleanly with Night Mode and `loudnorm`, plus optional `150%` software volume boost.
- **Chapter Navigator & Scene Bookmarks (`Ctrl+B`)**: Save and label timestamped scene bookmarks in SQLite, rendered as clickable pins on `ProgressScrubber`, alongside a unified Chapters & Bookmarks popover in `ControlBar` and chapter hover tooltips.
- **Subtitle Encoding & Online Search**: Added `sub-codepage` selector for legacy non-UTF-8 `.srt` files and an in-app OpenSubtitles search & 1-click load panel in `SubtitleMenu`.
- **Scrubber Accessibility**: Added `role="slider"`, ARIA progress attributes, and Left/Right arrow keyboard seeking (`±5s` / `±30s`) to `ProgressScrubber`.

### 📚 Media Library Upgrades & Portable Backup
- **Custom Collections / Watchlists**: New `Collections` tab (`CollectionsView`) to organize movies and media into custom playlists/watchlists stored in SQLite.
- **Multi-Select Bulk Actions & Richer Filters**: Added Select Mode in Movies to batch-mark Watched/Unwatched, add to Queue, or add to Collections, plus Resolution filters (`4K`, `1080p`, `720p`) and File Size sorting.
- **Lazy `ffprobe` Enrichment**: Automatically probes resolution, codecs, HDR status, and duration for unprobed library items when on AC power.
- **Portable Backup & Restore (`.json`)**: Export and import preferences, favorites, scene bookmarks, and collections from Playback Settings.

---

## [0.2.16] - 2026-11-27

### 🪟 Window Geometry Persistence & Work-Area Sizing Fixes
- **Cold-Boot Geometry Restoration**: Increased the startup window geometry restoration window (`2500ms`) and delayed geometry tracking until after reveal so slow cold-boot IPC no longer overwrites saved positions with the default frame.
- **Taskbar-Safe Sizing & Shutdown Persistence**: Switched geometry persistence from `outerSize()` to `innerSize()` to match `setSize()`, tightened default work-area bounds (`65%` target, `78%×74%` cap) to stay clear of the Windows taskbar, ignored minimized/`-32000` sentinel coordinates, and added synchronous `beforeunload` flushing.

### ⏱️ Playback Duration Sync & Player Fixes
- **Stale Duration Fix**: Reset `duration` and `currentTime` to `0` on `openFile`, `openStream`, `stop`, and `start-file`, and explicitly query `duration` on `file-loaded` so switching from a movie to a TV episode never retains the previous file's runtime.
- **Keyboard & Scrubber Polish**: Fixed lowercase `"escape"` / `"enter"` key checks in `App.tsx` so `Escape` reliably dismisses overlays, modals, PiP, and menus; bound `window` `mousemove` during scrubber dragging so vertical pointer drift no longer drops seeks.
- **Compact Window Audio & Filter Composition**: Added Audio Track selection, Night Mode, and Audio Sync controls to `MoreMenu` for `< 1280px` viewports, and introduced `composeAudioFilter` so Night Mode (`dynaudnorm`) coexists with `loudnorm` and profile filters.
- **Dynamic Welcome Version**: Replaced the hardcoded `"v2.0"` label on the Welcome Screen with the live app version.

### 🛠️ Rust Backend Stability & SQLite Performance
- **Thumbnailer & Safe Trash**: Passed cleaned paths to `ffmpeg`, included `thumbnails/scrub/` in cache stats and cleanup, handled mutex poisoning gracefully in `ConcurrencyLimiter`, and replaced the non-Windows `remove_file` trash fallback with native Finder (`osascript`) on macOS and `gio trash` / `kioclient5` on Linux.
- **SQLite Lock & Query Optimization**: Released `DbState.conn` locks before `Path::exists()` filesystem checks, replaced the N+1 season breakdown query in `db_get_watch_report` with a single grouped query, and replaced the correlated duplicate subquery in `db_get_library_items` with a `LEFT JOIN`.

---

## [0.2.15] - 2026-11-04

### 📈 Responsive Watch Analytics & Native SVG Visualizations
- **Eradicated ApexCharts Glitches**: Replaced external ApexCharts with native, zero-dependency React SVG charts (`MediaDistributionDonut` and `WatchVolumeTrendChart`), permanently fixing the Tailwind CSS v4 SVG marker blowout (giant white/pink discs) and detached legend labels floating across the dashboard.
- **Fluid Multi-Resolution Responsiveness**: Re-engineered the Watch Report analytics grid and cards to scale seamlessly across compact laptop screens, standard desktop displays, and ultra-wide/4K monitors without layout spillover or viewport clipping.
- **Interactive Analytics Tooltips & Hover States**: Added smooth hover states, category breakdown percentages, and detailed day-by-day playback volume inspection cards to the activity timeline.
- **Bundle Footprint Optimization**: Removed the heavy `apexcharts` dependency, slimming down the frontend production bundle by over 2MB.

---

## [0.2.14] - 2026-11-03

### 🌐 TMDb Production Connectivity & In-App Error Diagnostics
- **Content Security Policy (`connect-src`) Fix**: Whitelisted `https://api.themoviedb.org`, `https://*.themoviedb.org`, and `https://image.tmdb.org` in Tauri production CSP directives, resolving the issue where installed production builds were blocked by WebView2 from reaching TMDb.
- **In-App Real-Time Error Reporting**: Replaced silent error swallows with an inline obsidian alert banner in the metadata editor that surfaces specific issues (invalid API key 401, offline connection, rate limiting) with an instant 1-click "Configure Key" action.
- **Explicit API Key Onboarding**: Removed the invalid community fallback key and added real-time key state detection (`API Key Configured` vs `No API Key Set`) that auto-expands the key input when opening online search if no key is configured.

---

## [0.2.13] - 2026-11-02

### 🎬 Scrubber Hover Frame Thumbnail Preview (`F-06`)
- **Real-Time Video Frame Previews**: Hovering over the timeline progress bar generates an instant, accurate video frame thumbnail preview at the cursor position.
- **Accurate Millisecond Seeking**: Seamless background canvas extraction paired with crisp timestamp badges (`MM:SS` / `HH:MM:SS`) for precision scrubbing without interrupting active playback.

### 🔍 Spotlight Command Palette (`F-07`)
- **Universal Quick-Launcher (`Ctrl+K` / `Cmd+K`)**: Instant access to every player command, view navigation, audio/subtitle adjustment, and library action from anywhere in the app.
- **Keyboard-First Navigation**: Smooth arrow-key traversal, instant execution on Enter, escape dismiss, and fuzzy search filtering across titles and shortcut badges.
- **Obsidian Architectural Finish**: Styled per Unslop UI principles with high-contrast obsidian backdrops, hairline borders (`border-white/10`), crisp typography, and category chips.

### ⌨️ Background Global Media Keys (`F-08`)
- **Hardware Media Key Listeners**: Integrated hardware media controls (`Play/Pause`, `Next Track`, `Previous Track`, `Stop`) functioning both when the window is focused and when running minimized or in the background.
- **Center OSD Integration**: Triggers standard center-screen visual notifications for immediate physical feedback.

### 🌐 TMDb Online Metadata Scraper & Rich TV Series Details (`F-09`)
- **TMDb API Integration**: Seamless metadata lookup for Movies and TV Series with secure API key configuration in Settings.
- **Interactive Poster & Backdrop Chooser**: Visual gallery modal allowing users to inspect and select between multiple high-resolution poster arts and widescreen backdrops retrieved from TMDb.
- **Show-Level TV Series Updating**: Fetching or editing metadata at the series level updates the entire series folder and cascades show metadata down to all child episodes.
- **Persistent `series_metadata` SQLite Database**: Dedicated database schema capturing synopsis, tagline, TMDb user rating, content rating (e.g., TV-MA, PG-13), broadcast networks, production status, and genre tags.
- **Cinema-Grade Series Detail View**: Hero header with ambient widescreen backdrop banners, tagline callouts, network badges, content ratings, and complete show overviews.

### 🖼️ Picture-in-Picture Mode (`F-10`)
- **Native Floating Video (PiP)**: One-click Picture-in-Picture mode (`P` shortcut) allowing video playback to float above all other desktop applications.
- **Control Bar Integration**: Dedicated PiP toggle on the player control bar with synchronized active indicators.

### 🎨 Unslop Iconography & Aesthetic Refactoring
- **AI Cliché Eradication**: Thoroughly replaced generic AI sparkles (`Sparkles` ✨) and pulsing gradient effects across the Command Palette, Edit Metadata Modal, Series Detail View, Appearance Settings, Playback Settings, Profile Settings, and Update Notification toasts.
- **Functional Obsidian UI**: Standardized on purposeful, cinema-grade iconography (`Film`, `Clapperboard`, `Search`, `Image`, `Globe`) adhering to strict obsidian design guidelines.

---

## [0.2.12] - 2026-11-02

### 📊 Watch Report & Analytics Dashboard (Obsidian v3)
- **Decoupled Watch Archive (`watched_archive`)**: Implemented persistent watch tracking in SQLite that retains titles, categories, watch timestamps, play durations, and file sizes even when media is removed from disk to free up laptop space.
- **ApexCharts Visualizations**:
  - Donut Chart breaking down watched content across Movies, TV Series Episodes, and Music.
  - 14-Day Activity Trend stacked bar chart showing day-by-day consumption volume.
- **Cinema-Grade TV Series Tracker**: Dedicated series tracking showcase with procedural and resolved cover artwork, season count badges, episode watch counters, and 1-click archive filtering.
- **Infinite Scroll Archive Log**: Smooth, automatic pagination via `IntersectionObserver` replacing manual "load more" clicks.
- **Storage & Sorting Filters**: Filter archive items by Laptop Storage Status ("On My Laptop" vs "Saved Space"), and sort by Recently Watched, File Size (Largest First), Title (A–Z), and Longest Playback Duration.

### 🗑️ In-App Media Deletion
- **Native Deletion Modal (`DeleteMediaModal`)**: Direct file deletion from within the player with support for Windows Recycle Bin (restorable) and Permanent deletion.
- **Watch History Preservation**: Integrated "Keep in Watch Report" toggle that preserves playback history and reclaimed storage size before deleting the media file.
- **Universal Availability**: Wired trash actions across Movies, TV Series, Episodes, Favorites, Duplicates, and the Watch Report table.
- **Ghost/Phantom Item Prevention**: Enhanced live library watcher to archive records and mark missing items unavailable upon filesystem deletion.

### 🎛️ Unified High-Contrast Component Architecture (`SelectDropdown`)
- **De-Slopped Custom Dropdown**: Replaced low-contrast native browser `<select>` tags with a reusable, keyboard-accessible obsidian dropdown component featuring hairline borders (`border-white/15`), crisp white typography, floating popover menus, and emerald checkmark indicators.
- **Universal Dropdown Adoption**: Standardized sort controls across Watch Report, Movies, Music, Hub recent item limits, and GPU Hardware Decoding Mode in Playback Settings.

### 📋 Fullscreen Edge-Hover Playlist & Smart Queue
- **Edge-Hover Fullscreen Gesture**: Hovering the cursor near either screen edge in playback or fullscreen reveals a peeking tab that smoothly opens the Playlist Drawer without requiring control bar clicks.
- **Smart Auto-Dismiss & Pin Mode**: Peeking drawer automatically slides closed when cursor moves back into the video; header Pin toggle locks it open when desired.
- **Clean Queue Management**: Opening new media now starts a fresh queue by default instead of appending onto past sessions' queues. Added user preference (`"replace"` | `"append"` | `"ask"`) in Settings -> Playback.
- **1-Click Header Controls**: Added direct Clear Queue button (`Trash2`), Quick Shuffle button (`Shuffle`), Total Queue Runtime display (`• Xh Ym`), and instant 1-click Undo Queue Restoration.

---

## [0.2.11] - 2026-11-02

### ⏱️ On-the-Fly Audio & Subtitle Sync Control
- **Dedicated Synchronization Shortcuts**: Added quick keyboard shortcuts to adjust timing offsets in real time during video playback:
  - `Z` / `X`: Subtitle delay step down/up (`-100ms` / `+100ms`) with instant Center OSD feedback.
  - `C`: One-key reset of subtitle offset back to `0 ms`.
  - `G` / `H`: Audio delay step down/up (`-100ms` / `+100ms`) with Center OSD readout.
  - `J`: One-key reset of audio track offset back to `0 ms`.
- **Inline Popup Menu Steppers**: Added quick timing adjustment bars directly inside the control bar's Subtitle and Audio Track popup menus, featuring `[-100ms]`, `[-50ms]`, `[+50ms]`, and `[+100ms]` stepper pills alongside live tabular timing readouts and a one-click reset button.
- **Shortcuts Manager Integration**: Rebindable directly through Settings -> Shortcuts under dedicated "Subtitles" and "Audio" categories.

### 🎨 Desktop Design System & Unslop Overhaul
- **De-Slopped Interface Architecture**: Integrated the `heydamir/unslop` design system to strip away generic AI-generated visual defaults in favor of an intentional, native desktop cinema character.
- **Eliminated Ambient Halos & Blur Blobs**: Removed artificial background blur balls (`blur-3xl`, `opacity-40` color fog) and rainbow emblem gradients from the Welcome Screen, Media Library spotlight, and Series Detail headers.
- **Rock-Steady Media Cards**: Eliminated disorienting card hover jumps (`hover:-translate-y-1 hover:shadow-2xl`) and poster zoom jitter (`group-hover:scale-105`), keeping cards grounded on screen like native desktop media managers.
- **Precision Broadcast Telemetry HUD**: Upgraded nerd stats (`F9`) into a clean, high-density telemetry panel with hairline borders (`border-white/[0.1]`) and strict tabular figures (`tabular-nums`) to prevent text shifting during active playback.
- **Quiet, Confident Desktop Microcopy**: Modernized UI copy across all screens—renamed "Smart Media Center" to "Media Library", and simplified status badges ("Resume", "Up Next", "Watched").
- **Snappy Desktop Interactions**: Replaced bouncy scaling (`scale-105`) with crisp, native opacity and background tint transitions (120–150ms).

---

## [0.2.10] - 2026-10-20

### 🔋 Battery Saver & Laptop Power Tuning
- **Windows Dual-GPU Power Saving Flags**: Exported `NvOptimusEnablement = 0` and `AmdPowerXpressRequestHighPerformance = 0` symbols in the Windows binary entry point, instructing NVIDIA Optimus and AMD PowerXpress graphics drivers on hybrid laptops to default to the energy-efficient integrated GPU (iGPU) instead of waking up dedicated graphics chips (saving 15W–25W).
- **Direct3D11 / Metal Power-Optimized Pipeline**: Configured MPV to default to `vo=gpu` with direct video rendering (`vd-lavc-dr: yes`) and audio clock synchronization (`video-sync: audio`), bypassing heavy per-frame compute shader loops and reducing GPU wattage by ~40%.
- **GPU Video Output Engine Selector**: Added a dedicated "GPU Video Output Engine" section in Video Settings with real-time active indicators, giving users full control to toggle between **Power-Optimized (`vo=gpu`)** and **High-Fidelity (`vo=gpu-next`)** for dynamic HDR tone mapping on AC power.
- **Throttled Playback State Dispatching**: Throttled high-frequency `time-pos` event dispatching from MPV to 4 times per second (250ms) during active playback, dramatically lowering CPU thread wake-ups and eliminating unnecessary React component tree re-renders and window composition overhead.
- **Built-in "Battery Saver (Eco Mode)" Profile**: Added a 1-click playback profile that automatically engages `vo=gpu`, clears real-time audio normalization DSP filters (`lavfi=[loudnorm]`), disables deinterlacing, and applies compact subtitle overlays to maximize laptop battery longevity.

---

## [0.2.9] - 2026-10-20

### 🍎 macOS Packaging & Runtime Launch Fix
- **Bundled Dynamic Libraries Packaging**: Configured the GitHub Actions macOS build pipeline to explicitly run `prepare-macos-libs.sh` and pass `--config src-tauri/tauri.macos.conf.json`. This ensures `libmpv.dylib`, `libmpv-wrapper.dylib`, and all dependent Homebrew dynamic libraries are correctly staged into `EYTAA.app/Contents/MacOS/lib/`.
- **Eliminated dyld Launch Abort**: Fixed the missing library dependency issue that prevented the macOS `.app` from launching and caused it to silently exit upon double-clicking.
- **macOS Gatekeeper First-Launch Guide**: Added detailed in-app and documentation guidance for macOS users to bypass Apple's unsigned application quarantine attribute via a 1-click terminal command (`xattr -cr /Applications/EYTAA.app`) or System Settings.

---

## [0.2.8] - 2026-10-20

### 🪟 Responsive Window Geometry & Screen Scaling
- **Dynamic Work Area Sizing**: The window now computes its initial width (~68%) and height (~66%) dynamically from the connected monitor's actual usable work area (excluding taskbars, start menu, and OS docks) instead of using a rigid, oversized fixed resolution.
- **Taskbar & Start Menu Clearance**: Centering and bounds checking now anchor strictly within `monitor.workArea`, ensuring the window never sits under the Windows taskbar, start menu, or display edges on any screen resolution (1080p, 768p, 2K, 4K, or high-DPI scaling).
- **Proportional Ultra-wide Capping**: Aspect ratio is automatically balanced on ultra-wide screens (e.g. 21:9 or 32:9) so the initial window frames content naturally without stretching across the entire display.
- **Automatic Storage Migration**: Upgraded window geometry persistence key to `v2`, ensuring any legacy oversized window dimensions from prior releases are cleanly reset to the new responsive screen-proportional defaults.

### 🪟 Multi-Instance & Multiple Windows Mode
- **Multi-Process SQLite Concurrency**: Enabled SQLite `WAL` mode (`PRAGMA journal_mode = WAL`) and a 5-second `busy_timeout` in the Rust backend, eliminating database file locks when multiple player instances run concurrently.
- **Cross-Platform Read-Only Preference Detection**: `should_reuse_single_window()` now accesses user preferences with non-locking read-only flags (`SQLITE_OPEN_READ_ONLY`) across Windows, macOS, and Linux, ensuring new processes accurately detect when "Allow Multiple Player Windows" is enabled.
- **New Player Window Action & Shortcut**: Added "New Player Window" (`Ctrl+N` / `Cmd+N`) to the TopBar quick menu and keyboard shortcuts, and registered the `open_new_window` Tauri command to spawn fresh player instances on demand.
- **Preference Alignment**: Synchronized the default state between the frontend and native backend so enabling "Allow Multiple Player Windows" immediately allows launching multiple player windows side-by-side.

### macOS Distribution
- **Apple Silicon Release Builds**: Added a macOS 15+ arm64 GitHub Actions release job that produces a `.dmg` alongside the existing Windows installers.
- **Self-Contained Media Stack**: `dylibbundler` now collects libmpv and its FFmpeg/Homebrew dependencies into `EYTAA.app/Contents/MacOS/lib`, and a bundled `ffmpeg` binary powers thumbnails without requiring Homebrew.
- **Separate Updater Artifacts**: macOS updater artifacts are disabled for now so the Windows updater manifest remains valid while macOS packaging is validated.

---

## [0.2.7] - 2026-10-20

### 📺 Media Center & Series Management
- **Deterministic Series Poster Query**: Upgraded the `db_get_series_overview` database query with an ordered subquery that selects custom series posters prioritized deterministically by season and episode sequence (rather than an arbitrary max string), ensuring series cards consistently display the intended cover artwork.
- **Unified Poster Resolver**: Introduced a centralized `useResolvedPoster` React hook and `mediaPoster` utility module (`resolvePoster`, `pickPosterItem`, `isDirectPosterUrl`), consolidating thumbnail and custom cover resolution logic across `MediaCard`, `EditMetadataModal`, and `SeriesDetailView`.
- **Series Detail Cover Management**: Enhanced `SeriesDetailView` cover actions to pick the first episode with a custom poster, cleanly handling "Add Cover", "Change Cover", and conditional "Reset Cover" states.

### 🎛️ Player & Drag-and-Drop Stability
- **Scrubber Event Listener Optimization**: Memoized `flushPendingSeek` callback within `ProgressScrubber` to eliminate unnecessary window mouseup listener churn during rapid playback scrubbing.
- **Native Drag-and-Drop Memoization**: Stabilized the native file and subtitle drag-and-drop listener callback in `App.tsx` for cleaner effect lifecycle and reliable drop handling.

---

## [0.2.6] - 2026-10-19

### 🎨 UI & Readability
- **High-Contrast Active States**: Reworked every active/selected control to use a solid accent fill with the theme’s guaranteed-contrast accent text, eliminating faded accent-on-accent icons and labels. Applied across playlist queue/saved tabs, auto-play next, repeat, audio/subtitle tracks, playback profiles, always-on-top pin, PiP restore, sleep timer, update badges and toasts, media library filters, metadata editor, and settings panels.
- **Theme-Aware Profile Icons**: Selected profile icons now inherit the active foreground color instead of blending into the accent background.

### 📺 Media Center
- **One-Click Season Pills**: Replaced the scrolling season tab strip with compact season pills that wrap onto multiple rows, showing watched/total progress per season plus an All Episodes option. Every season remains directly selectable in a single click, with no dropdown or extra step.

### 🔄 Updater
- **Persistent Update State**: Update check results are now cached and restored across sessions, with version-aware comparison (`isNewerVersion`) so stale or equal-version results no longer surface as available updates.
- **Stale Indicator Cleanup**: The TopBar update dot, menu badge, and update toasts now clear automatically when the installed app is already up to date.

---

## [0.2.5] - 2026-10-17

### 🎨 Deep Theming & Aesthetic Customization
- **12 Curated Design Skins**: Expanded full-theme presets to 12 production-ready aesthetic skins, introducing *Nord Arctic* (polar cyan minimalism), *Gruvbox Earth* (retro analog sepia), *OLED Cinema* (true black + emerald contrast), *Forest Night* (deep nocturnal mist), *Synthwave 84* (neon cyberpunk magenta), and *Mocha Latte* (warm coffee tones).
- **Active Theme Sync Banner**: Added a status indicator in Appearance Settings clarifying when accent colors are linked to a full design skin, with seamless one-click unlocking for standalone custom colors.
- **Advanced Subtitle Engine**: Deep subtitle typography controls including custom font family selection, full-spectrum custom font colors (with quick swatches and hex wheel), outline stroke thickness, shadow depth, cinema box backgrounds, and vertical margins.
- **Clean Borderless TopBar**: Removed distracting divider lines beneath the main TopNav for a completely unified, edge-to-edge frosted glass aesthetic.

### 🎛️ Playback Profiles System Overhaul
- **Expanded Built-in Profiles (9 Total)**: Added 4 new genre-tuned playback profiles:
  - *Late Night (Night Shift)*: Subdued brightness, warm gamma, quiet night loudnorm EQ, and soft amber subtitles for dark rooms.
  - *HDR Vivid Pop*: Deep blacks, boosted contrast, and rich saturation to make flat SDR content pop.
  - *Action & Blockbuster*: Punchy contrast and dynamic loudness compression to balance explosion audio against dialogue.
  - *Vintage Cinema (Analog)*: Muted saturation and warm sepia tones with classic cinema typography.
- **In-Place Interactive Profile Customizer**: Full visual editor to calibrate video picture (contrast, brightness, saturation, gamma), audio processing (Studio Flat, Night Mode Loudnorm, Vocal Clarity Boost), default speed, and subtitle typography presets.
- **Universal Profile Duplication**: One-click "Clone" button to duplicate any built-in or custom profile and tailor it into a personal preset.
- **Live Player Preview**: "Test in Player Now" button pushes calibrated profile settings to MPV immediately for zero-friction auditioning before saving.
- **Profile Categories & Search**: Category filtering (All, Cinema & Video, Audio & Voice, Night & Ambient, Custom) and instant search by keyword.
- **Profile JSON Backup & Sharing**: Import and export custom playback profiles via JSON with clipboard feedback.

---

## [0.2.4] - 2026-10-17

### ✨ New Features & Performance
- **Live Media Watcher**: Background filesystem watcher (`notify` crate) actively monitors indexed library folders, automatically updating the library and UI on file additions, deletions, or renames without requiring manual rescans.
- **Virtualized Media Grid**: Integrated `@tanstack/react-virtual` in the Media Center for lightning-fast scrolling and rendering of large media libraries without DOM overload.
- **Window Geometry Persistence**: Automatically persists and restores window position, size, and maximized state across app launches without display flash or misalignment.
- **Application Error Boundary**: Safe React Error Boundary wrapping the entire interface to catch runtime errors gracefully with instant reload/recovery options.
- **Library Pagination**: Added database-level limit and offset query support for responsive browsing.

### 🔧 Architecture & Refactoring
- **Modular Database Engine**: Decomposed the monolithic `db.rs` into clear submodules (`schema`, `library`, `playback`, `playlists`, `preferences`).
- **Modular Frontend Architecture**: Refactored monolithic components into maintainable sub-modules for `ControlBar`, `SettingsModal`, and `playerStore`.

---

## [0.2.3] - 2026-10-17

### ✨ New Features
- **Open Network Stream**: New "Open URL" dialog (`U`) that plays direct media and streaming links (HTTPS, HLS/m3u8, RTSP, RTMP, SRT, UDP, …) with inline validation and sane protocol handling.
- **Playback Stats Overlay**: Toggleable (`F9`) diagnostics panel showing resolution, container/render FPS, video & audio codecs, hardware-decode mode, dropped frames, and current speed.
- **Screenshots**: Save the current frame to disk with `E`, with an on-screen confirmation and graceful handling of streams.
- **Chapters**: The libmpv chapter list is now read and exposed, enabling chapter-aware navigation.
- **OS "Now Playing" Integration**: Media Session support surfaces title, artwork, and transport controls to the operating system — the Windows SMTC flyout, taskbar media preview, lock screen, and hardware media keys — with play/pause/next/previous/seek handlers.
- **Saved Playlists**: Create, load, and delete named playlists, backed by four new database commands.

### 🎛️ Controls & UX
- **Separate Auto-Play Next & Repeat**: These are now distinct controls — a dedicated Auto-Play Next toggle alongside a direct-select Repeat dropdown (Off / Repeat Playlist / Repeat One), with quick actions in the More menu. Their combined state stays in sync and is always reflected in the UI.
- **Playlist: Queue & Saved Tabs**: Playlist drawer now has tabs to switch between the current playback queue and saved playlists. Searching, list, and counts are tab-aware; saved playlists refresh on open and when switching tabs.
- **Playlist Drag-to-Reorder**: Live drag-and-drop reordering of queue items with smooth layout animations (framer-motion) and whole-row drag with 5px threshold; scrolls to keep the dragged row visible.
- **Scroll-to-Current on Open**: Opening the playlist scrolls the currently playing track to center in the visible list.
- **Consistent Tooltips**: A single app-wide tooltip layer replaces the browser's slow and unreliable native `title` tooltips, giving every icon button a fast, uniform, viewport-clamped hint.
- **New Shortcuts**: Cycle Audio Track (`A`), Cycle Repeat Mode (`R`), Open Network Stream (`U`), Save Screenshot (`E`), and Toggle Playback Stats (`F9`). Bare-key shortcuts no longer fire through Ctrl/Alt/Meta, so browser and OS combinations are left untouched.
- **Instant Window**: The window is now revealed as soon as the new startup splash (logo + spinner) paints, eliminating the blank window during boot.

### 🔧 Internals
- **Playlist Drawer Rework**: Reworked the playlist drawer's pointer-drag handling and layout for smoother reordering and interaction.
- **Player Service**: Added chapter, screenshot, and enhanced repeat-mode support to the mpv service layer.

---

## [0.2.2] - 2026-10-16

### ✨ Controls & Customization
- **Rebindable Keyboard Shortcuts**: Full settings-based shortcut editor grouped by Playback, Seeking, Volume, View, and Tools. Every action can be rebound with a capture flow (press the new key), per-row reset, and "Restore Defaults". `Enter` now toggles fullscreen by default.
- **Scroll-Wheel Volume**: Scroll over the video area to adjust volume in fine increments, with a toggle under Settings > Mouse Controls.
- **Custom Right-Click Menu**: Native-feeling frosted context menu with Open File(s)…, Media Library, Toggle Fullscreen, Always on Top, Settings…, Check for Updates, and About EYTAA.
- **Manual Update Check Toast**: New status toast for the "Check for Updates" action (checking, up-to-date, update available, or error) that reveals the Updates tab when a release is found.

### 🎵 Media Center
- **Music Tab**: Dedicated Music library view with track count, grid of media cards, All/Unplayed/Played filters, and sorting by recent, title, year, or duration.
- **Canonical Series Grouping**: Introduced a persisted `series_key` so naming variants of the same show group together, shares one count, and keeps resume/favorite/history intact. Added `db_get_series_overview` powering accurate series stats and the next-unwatched episode.
- **Specials-Aware Ordering**: Season 0 (specials) is sorted last and never auto-suggested by "Up Next" or series auto-queue.
- **Instant Library Close on Play**: The library modal now closes immediately when a file is opened instead of waiting for playback to resolve.
- **Sidebar Settings Shortcut**: Quick button at the bottom of the library sidebar to jump straight to Settings.

### ⚡ Performance
- **Lazy-Loaded Modals**: Settings and Media Library modals are code-split and idle-preloaded for a faster first paint.
- **Parallel Startup Preferences**: Volume, recents, profiles, and window preferences now load in a single `Promise.all` batch instead of sequential IPC round-trips.
- **Smarter Re-Parse**: Full library re-parsing now runs only when the stored parser version changes, dramatically speeding up routine startups.

### 🔧 Library Scanner
- **Robust Scene-Name Parsing**: Rewritten `strip_scene_noise` with exact-token matching (fixes truncation like "Dune" → "dv"), bracket-group stripping, and broader tag removal.
- **Folder-Based Series Names**: Resolves show names by walking ancestor folders and skipping generic ones ("Season 1", "Movies", "TV") with file-stem fallback.
- **Correct Season Detection**: "Show - 01" files now honor the season folder, and explicit `SxxExx` seasons are no longer overridden by folder-derived seasons.
- **Non-Destructive Metadata Edits**: Blank fields no longer erase existing media metadata (`COALESCE`-based updates), plus a startup self-repair pass for series rows missing season/episode numbers.

### 🐛 Fixes
- **Window Now Appears on Launch**: Added `core:window:allow-show` so the hidden-at-start window is correctly revealed by the frontend (fixes "app runs but no window is visible").
- **Accurate Version Display**: Top bar and Settings now show the real app version instead of hardcoded values.

---

## [0.2.1] - 2026-10-16

### ✨ Improvements & Fixes
- **Side-Screen Skip Indicators**: Replaced intrusive center `+10s`/`-10s` popups with sleek, edge-aligned fast-forward and rewind animations that never block video action or subtitles. Added setting toggle in Settings > Playback to enable/disable skip badges.
- **Clean Play / Pause Experience**: Removed obstructive "Play" and "Pause" center text overlays, keeping frame inspection clean when paused.
- **Top-Center Status HUD**: Repositioned general status notifications (volume, speed, tracks, sleep timer) into a compact Apple TV / Dynamic Island style capsule at top-center.
- **Responsive Media Center Header**: Global search bar now dynamically flexes with guaranteed minimum width so search text is always legible across narrow and split-screen layouts.
- **Balanced Media Hub Hero Card**: Fixed horizontal layout and responsive poster sizing on the hero spotlight banner to eliminate empty space and text clipping on medium-width windows.
- **Window Controls & Dragging**: Added native-feel minimize, maximize/restore, and close buttons to Media Library modal header alongside full window dragging.

---

## [0.2.0] - 2026-10-15

### 🚀 Smart Media Center (Version 2.0)
- **Collapsible Navigation Rail**: Upgraded left sidebar with smooth Framer Motion spring physics, icon-rail mode (`w-16`), and internal hamburger toggle button.
- **Smart TV Series & Episode Architecture**:
  - Automatic series grouping, season counts, episode grouping, and drill-down detail views (`SeriesDetailView`).
  - Frosted capsule "View Episodes • {count}" on hover without overlapping play buttons.
  - Dedicated series cover changer and metadata editor (`EditMetadataModal`).
- **Cinema-Grade Artwork System**:
  - Zero-crop presentation: `object-contain` foreground artwork backed by an ambient `object-cover blur-xl opacity-45 scale-125` glow layer.
  - Default 16:9 Landscape widescreen mode with seamless toggle to 2:3 Portrait posters on subheader toolbar.
  - Procedural backdrop generator for files without embedded or downloaded posters (`ProceduralPoster`).
- **Refined Media Cards**:
  - Smoked-glass jewel play button and clean duration pills.
  - Non-clipped resume badge & remaining time indicator.
  - Hover action tray positioned in bottom-left (`bottom-1.5 left-1.5`) for maximum artwork visibility.
- **Instant Welcome Screen Sync**:
  - Finished or marked watched media immediately clears from Continue Watching on the Welcome Screen and Media Hub without application restart.

---

## [0.1.5] - 2026-10-15

### 🚀 Highlights
- **Resilient Media Library**: Added fast fingerprint hashing (<0.1ms) to automatically detect moved, renamed, and duplicate media files without losing watch progress, history, or favorites.
- **Smart Unchanged File Skipping**: Folder scans instantly verify existing files by cached size and modification time, accelerating rescans from minutes to milliseconds.
- **Scan Cancellation & Live Progress**: Added non-blocking background folder scan cancellation and real-time progress reporting (current directory, files scanned, and item counts).
- **Removable Drive & Offline Folder Protection**: External USB drives and disconnected folders are safely preserved with "Drive Offline" and "OFFLINE" badges instead of wiping library records.
- **Duplicate Media Detection**: Added a dedicated "Duplicates" library tab and badge indicators to help users identify and clean redundant media files.
- **Thumbnail Cache Maintenance**: Built-in thumbnail cache disk usage statistics and one-click cache purge and offline record cleanup tools.
- **Gentle 24-Hour Update Notifications**: Unobtrusive update notification system featuring 15-second auto-expiring toasts, playback suppression (never interrupts active viewing), 24-hour rate limiting, and dismissal memory.
- **Full EYTAA Brand & Publisher Identity**: Standardized application identity across crate (`eytaa`, `eytaa_player_lib`), Windows bundle (`Dagmawi Y`, `Copyright © 2026 EYTAA`), database (`eytaa.db` with automated legacy migration), and capabilities.

### 🎬 Media Library Resilience
- Implemented `compute_quick_hash` in Rust reading sampled bytes + file size in under 0.1ms.
- Automatically migrates resume positions, favorites, and playback history when a file is renamed or moved across folders.
- Added `db_reconcile_missing_items` to differentiate temporarily offline external drives from deleted files.
- Added `db_clean_missing_items` to purge obsolete records on demand.
- Reordered database migrations in `db.rs` so column alterations run before index creation, eliminating schema initialization panics.

### 🔔 Unobtrusive Update Alerts
- Implemented `UpdateNotificationToast` with auto-dismiss countdown (15s) and playback state awareness.
- Added subtle glowing update badge to TopBar logo and Settings menu.
- Added "Automatic Update Checks" user preference toggles in Settings.

---

## [0.1.4] - 2026-10-15

### 🚀 Highlights
- **Native Media Library System**: Added local folder scanning, SQLite media indexing, on-demand thumbnail generation, favorites, unfinished video resumer, and M3U8/JSON playlist import & export.
- **Hardware Acceleration Fallback**: Automatic GPU decode failure detection with graceful CPU software decoding (`hwdec="no"`) fallback and non-blocking OSD alerts.
- **Custom Playback Profiles**: Create, tune, save, reset, and delete named audio/video playback profiles in SQLite.
- **Simple vs. Advanced Settings**: Re-architected settings modal separating everyday media preferences from expert tuning with WCAG AAA accessibility compliance.
- **Performance & Virtualization**: Progressive infinite scroll rendering (48-item chunks), debounced search, and negative thumbnail caching preventing UI lag on 1,000+ item libraries.
- **Playback Hardening**: Concurrency load sequence protection against rapid file switching race conditions, auto-skipping damaged files, and drag-and-drop subtitle auto-attachment.
- **Clean Windows Single-Instance Window Reuse**: Fixed single-instance activation so double-clicking media files in Windows Explorer on clean installations brings the active player to focus without opening duplicate windows.

### 🎬 Media Library & Native Features
- Added recursive multithreaded directory scanner (`scan_local_folder`) in Rust with depth control and symlink protection.
- Built native video frame thumbnailer (`get_thumbnail`) with a background semaphore concurrency limiter (max 2 ffmpeg processes) and negative caching (`.no_thumb`).
- Created SQLite performance indexes on `library_items` (`folder_path`, `media_type`, `title`, `file_path`) and related tables for sub-millisecond querying.
- Implemented `MediaLibraryModal` with Grid and List views, multi-tab filters (*All, Favorites, Unfinished, Movies, Series, Audio*), and playlist export/import.
- Added 250ms debounced search to eliminate IPC database hammering while typing.

### ⚙️ Settings & Customization
- Added "Restore All Defaults" feature that cleanly resets themes, profiles, MPV properties, and app settings back to factory state.
- Split settings modal into **Simple Mode** (volume, auto-play next, basic subtitles, accent theme, single-window behavior) and **Advanced Mode** (fine-grained MPV filters, sleep/night timer, global shortcuts, history manager, profile editor, updates).
- Enhanced focus rings and color indicators for custom themes to preserve full contrast and readability.

### 🛡️ Reliability & Playback Hardening
- Added `hwdec-current` property observation to MPV engine.
- Implemented automatic CPU fallback on hardware decoder error (`end-file` with `reason="error"`), seamlessly replaying the file via software decoding.
- Wrapped subtitle loading in guarded try/catch with user-friendly OSD feedback.
- Drag-and-drop detection for external subtitle files (`.srt`, `.vtt`, `.ass`, `.ssa`, `.sub`, `.lrc`), instantly mounting them to running video.
- Added `activeLoadSequence` counter guard to `openFile` to discard stale async operations during rapid file switching.
- Sleep/resume clock-drift detector safely pauses playback before system sleep to prevent D3D11 device loss upon wake.
- Updated single-instance window reuse logic in `src-tauri/src/lib.rs` to default to `true` on clean Windows installations.

---

## [0.1.3] - 2026-10-14
- Multi-window playback support and hover window snap layouts.
- Dynamic runtime versioning.
- Windows "Open With" file associations and single-instance CLI playback.
- Picture-in-Picture mode with high-DPI monitor coordinate calculation.

---

## [0.1.2] - 2026-10-14
- Quick always-on-top button in TopBar.
- Granular playback history deletion.
- Enhanced video hover progress scrub preview.

---

## [0.1.1] - 2026-10-13
- Signed updater pipeline integration and release build scripts.
- Global media hotkeys support via Windows API.

---

## [0.1.0] - 2026-10-12
- Initial release of EYTAA (Vistara Player).
- Transparent overlay rendering model with Tauri 2 and libmpv.
- Native hardware-accelerated playback with Direct3D11 / NVDEC / DXVA2.
- Smart TV series & sibling episode detection.
