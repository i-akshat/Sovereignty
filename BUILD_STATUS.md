# SOVEREIGNTY — BUILD STATUS

Last Updated: 2026-12-11

## Architecture & Technical Decisions
- **Stack**: React 19 + TypeScript + Vite 6 + Tailwind CSS v4 + React Router (`BrowserRouter` with `import.meta.env.BASE_URL`) + Dexie (IndexedDB) + Zod + TipTap (Rich Text Editor) + Three.js / React Three Fiber / Drei (lazy-loaded Spatial Observatory) + Lucide Icons + `vite-plugin-pwa`.
- **Self-Hosted Offline Typography**: `@fontsource-variable/newsreader`, `@fontsource-variable/cormorant-garamond`, `@fontsource-variable/inter`, and `@fontsource-variable/jetbrains-mono` bundled locally in `dist/assets/` — zero external font CDNs or paid font services required.
- **Local-First Persistence**: Dexie v4 over IndexedDB (`sovereignty_universe_v1`) with Zod schema validation, debounced auto-save, `localStorage` draft recovery cache, persistent storage request (`navigator.storage.persist()`), and full JSON backup/restore.
- **Privacy & Publishing Architecture**: Strictly local-first. Zero telemetry, zero external API calls, zero fake collaboration or sync buttons. Static publishing (`PublishPage`) strictly filters out all `private`, `shared`, and `collaborative` items via `filterPublishableItems()` and produces a self-contained static HTML edition after explicit user review.

## Completed Features
- [x] **Design System**: Obsidian Dark & Warm Parchment Light themes, 5 user-selectable accent palettes, bundled editorial serif/sans/mono typography, inline SVG paper grain, reusable primitives (`src/components/ui/Primitives.tsx`).
- [x] **Adaptive Application Shell**: Collapsible desktop sidebar, tablet layout, mobile top bar + thumb-friendly bottom navigation + slide-over world drawer, `ErrorBoundary`, global `SearchModal` (`Ctrl+K`), global `QuickCaptureModal`.
- [x] **Personal Home (`HomePage.tsx`)**: Modular customizable widgets, daily reflection prompt that saves directly to a journal, writing shortcuts, real activity counts, On This Day memories, sample universe notice with one-click removal.
- [x] **World A — Journal (`JournalPage.tsx`)**: Multi-journal shelf with custom covers/icons/accents, create/rename/delete journals, TipTap rich-text editor (headings, formatting, highlight, lists, checklists, quotes, code blocks, links, images, file attachments, tables), 11 genuinely editable templates, pin/favorite/milestone/archive/duplicate/move, auto-save status, crash-draft recovery, full-screen focus mode.
- [x] **World B — Library (`LibraryPage.tsx`)**: Collections & nested sub-collections, 5 resource types (note, document, idea, reading, research), nested sub-pages, custom key-value properties, tags, attachments, backlinks, related notes, grid/list views, filtering & sorting.
- [x] **World C — Atlas (`AtlasPage.tsx`)**: Interactive SVG Knowledge Constellation with zoom/pan, world/tag filtering, node inspector, direct connection creation (`addKnowledgeLink`), and an accessible List View alternative.
- [x] **World D — Archive (`ArchivePage.tsx`)**: Chronological Timeline, interactive Monthly Calendar, On This Day across previous years, milestone & archive filters, historical search.
- [x] **World E — Studio (`StudioPage.tsx`)**: Projects, Goals (with progress sliders & horizons), Tasks & Milestones, List/Board/Timeline/Deadlines/Goals views, linked knowledge panels.
- [x] **3D Spatial Observatory (`ObservatoryPage.tsx` + `ObservatoryScene.tsx`)**: Lazy-loaded Three.js / React Three Fiber architectural astrolabe with clickable orbiting Journal volumes, Library crystals, and Studio project nodes; respects `reducedMotion`; falls back gracefully to a 2D Spatial Index when WebGL is unavailable or disabled.
- [x] **Privacy & Static Publishing (`PublishPage.tsx`)**: Full 5-tier visibility architecture (`private`, `public`, `unlisted`, `shared`, `collaborative`), review-before-export static HTML generator.
- [x] **Personalization & Backup (`SettingsPage.tsx`)**: Theme, accent palette, reading scale, reduced motion, 3D toggle, storage quota diagnostics, full JSON universe export & merge/replace import.
- [x] **PWA & Deployment**: `vite-plugin-pwa` manifest & Workbox service worker (app shell only, never caches private data), `netlify.toml`, `.github/workflows/deploy.yml`, `public/404.html` SPA redirect for GitHub Pages subpath hosting.

## Features In Progress
- None (all core phases complete).

## Remaining Features
- None in the local-first standalone scope. Multi-device sync, shared permissions, and real-time collaboration require a dedicated backend service in a future phase.

## Known Bugs
- None observed across unit, integration, build, and Playwright desktop/mobile/tablet/offline tests.

## Test Results
- **TypeScript (`npm.cmd run lint` / `tsc -b --noEmit`)**: Passed with 0 errors.
- **Vitest (`npm.cmd test`)**: 2 test files, 8/8 tests passed (`src/test/databaseAndPublishing.test.ts`, `src/test/appWorkflows.test.tsx`).
- **Playwright E2E (`npx.cmd playwright test`)**: 4/4 active tests passed across `chromium-desktop` (`1280x800`), tablet (`768x1024`), `chromium-mobile` (`390x844`), and offline PWA verification (2 project-scoped skips for single-run tablet/PWA suites). Zero horizontal overflow across all tested viewports, reload persistence verified, private-item exclusion verified, offline app-shell verified.

## Build Results
- **Root / Netlify build (`npm.cmd run build`)**: Succeeded in ~7.0s (`dist/` generated with 59 PWA precache entries, code-split chunks, lazy-loaded Three.js chunk).
- **GitHub Pages Subpath build (`VITE_BASE_PATH="/sovereignty-pages/" npm.cmd run build`)**: Succeeded cleanly with subpath asset prefixes in `dist/index.html`.

## Deployment Status
- Ready for deployment to **Netlify** (`netlify.toml` configured with `npm run build`, publish `dist`, SPA fallback) and **GitHub Pages** (`.github/workflows/deploy.yml` configured with dynamic `VITE_BASE_PATH` and `public/404.html`).

## Honest Limitations
- **Cross-device sync**: Local-only in this release (IndexedDB per browser profile). Manual JSON export/import in Preferences transfers data between devices.
- **Shared & Collaborative visibility**: Modeled in the schema and labeled honestly in the UI, but real-time collaboration and server-enforced remote permissions are unavailable without a backend.
- **Unlisted static publications**: Rely on a randomly generated slug/URL rather than cryptographic access control or password protection.
- **Browser storage durability**: Persistent storage (`navigator.storage.persist()`) is requested where supported, but browser storage is still subject to browser/OS profile resets; regular JSON backups are recommended.
