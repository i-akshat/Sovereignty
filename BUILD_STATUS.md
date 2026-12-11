# SOVEREIGNTY — BUILD STATUS

Last Updated: 2026-12-11 (v1.1.0 Visual & 3D Sanctuary Upgrade)

## Architecture & Technical Decisions
- **Stack**: React 19 + TypeScript + Vite 6 + Tailwind CSS v4 + React Router (`BrowserRouter` with `import.meta.env.BASE_URL`) + Dexie (IndexedDB) + Zod + TipTap + Three.js / React Three Fiber / Drei (custom GLSL shaders + procedural 3D codex & architectural colonnade) + GSAP + ScrollTrigger + Lenis + Apache ECharts + Lucide Icons + `vite-plugin-pwa`.
- **Cinematic Opening (`CinematicLoader.tsx`)**: GSAP-choreographed obsidian & gold astrolabe seal reveal with real vault-hydration progress, instant "Enter Sanctuary" / skip action, `introSeen` fast-follow, `Replay Opening` button, and full `reducedMotion` bypass.
- **Home 3D Architectural Sanctuary (`SanctuaryCanvas.tsx` + `HomePage.tsx`)**: Full-bleed WebGL Three.js scene on entry featuring a custom GLSL atmospheric shader backdrop, levitating 3D hardcover Codex, rotating brass meridian gimbal rings, colonnade pillars, golden particle motes, and interactive orbiting Journal volumes & Knowledge crystals — paired with Lenis smooth scrolling and GSAP ScrollTrigger editorial chapters.
- **Atlas & Archive ECharts (`AtlasGraphChart.tsx` + `ArchiveCadenceChart.tsx`)**: Physics-based force-directed knowledge constellation with roam/zoom, adjacency focus highlighting, and real archival writing cadence visualization.
- **Self-Hosted Offline Typography**: `@fontsource-variable/newsreader`, `@fontsource-variable/cormorant-garamond`, `@fontsource-variable/inter`, and `@fontsource-variable/jetbrains-mono` bundled locally.
- **Local-First Persistence & Privacy**: Dexie v4 (`sovereignty_universe_v1`) with Zod validation, debounced auto-save, crash-draft recovery, persistent storage requests, full JSON export/import, and static HTML publishing excluding all private items.

## Test Results
- **TypeScript (`npm.cmd run lint`)**: Passed (`0` errors).
- **Vitest (`npm.cmd test`)**: `2` files, `8/8` tests passed (`src/test/databaseAndPublishing.test.ts`, `src/test/appWorkflows.test.tsx`).
- **Playwright E2E (`npx.cmd playwright test`)**: `4/4` active tests passed across desktop (`1280x800`), tablet (`768x1024`), mobile (`390x844`), and offline PWA verification (`2` single-project skips). Verified Cinematic Loader, 3D Sanctuary entry, journal creation/rename/edit/reload persistence, global search, Atlas ECharts Constellation & Index List, Archive Calendar & Timeline, Studio persistence, private-item exclusion, theme persistence, zero horizontal overflow, and offline PWA caching.

## Build & Deployment Status
- **Production Build (`npm.cmd run build`)**: Succeeded (`62` PWA precache entries, code-split chunks).
- **GitHub Repository**: https://github.com/i-akshat/Sovereignty
- **GitHub Pages**: https://i-akshat.github.io/Sovereignty/ (`.github/workflows/deploy.yml`)
- **GitHub Packages**: `@i-akshat/sovereignty` (npm) & `ghcr.io/i-akshat/sovereignty` (container) via `.github/workflows/package.yml`
- **Netlify**: Preconfigured via `netlify.toml`

## Honest Limitations
- Cross-device sync is manual via JSON Export/Import in Preferences (no paid backend or remote database).
- `Shared` and `Collaborative` visibility modes are modeled in the schema and labeled as unavailable without a backend.
- `Unlisted` static exports rely on an unguessable slug rather than cryptographic access control.
- Browser IndexedDB durability depends on browser/OS storage policies (`navigator.storage.persist()` requested where supported).
