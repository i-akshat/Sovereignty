# Changelog

## 2.0.1 · 2026-12-12

- Fixed PWA updates so a new app shell activates and reloads automatically. This prevents returning browsers from remaining on an older first-run screen after a release.
- Kept new diaries password-free by default; optional on-device encryption remains an explicit choice in Settings.
- Rebuilt the production bundle and release downloads for this patch.

## 2.0.0 · 2026-12-12

### Diary first

- Removed the required first-run password screen. New diaries open directly, save to local IndexedDB, and keep entries private by default.
- Made on-device encryption an explicit optional setting. Existing encrypted diaries remain protected by their existing key.
- Added a dedicated local public reader and a clarified HTML export flow. Public entries are never uploaded automatically.
- Reordered the workspace around Today, Diary, Calendar, Reflections, and Public, with projects and knowledge tools under secondary navigation.
- Reworked the writing room, archive, spatial scenes, and 3D opening around a tactile editorial paper-and-ink direction.
- Added a real readiness-based first-open sequence with a skip path, scroll-led home camera choreography, and optional free orbit.
- Added an additive Dexie v5 migration for entry weather, location, and time-of-day fields, including re-encryption for diaries with optional encryption enabled.

### Reference-led interface

- Continued the React Three Fiber / Three.js, custom GLSL, GSAP ScrollTrigger, and Lenis scene stack.
- Refined Apache ECharts archive, insight, and connection views. React Bits, Kokonut UI, Watermelon UI, Redquill, and Xenolex informed interaction and visual composition.

### Release checks

- `npm run lint` passed.
- `npm test` passed: 13 tests across 3 files.
- `npm run build` passed. The Three.js vendor chunk remains about 1.15 MB minified.
- Playwright was attempted; this environment lacks its Chromium binary and cannot resolve the official browser download host, so visual/E2E coverage could not run here.

## 1.4.0 · 2026-12-12

### A private journal

- Added a local passphrase vault that encrypts journal text with Web Crypto AES-GCM and PBKDF2. Existing pages migrate in one transaction; a sealed backup can be restored with its passphrase. There is no passphrase recovery.
- Added manual and inactivity locking, a quieter entry ritual, visible privacy choices, and a separate Vault room for pages kept out of everyday search, archive, links, insights, and publishing.
- Added optional mood marks to writing and the seed data, with vault state and mood included in the database migration.

### Memory and reflection

- Reworked the Archive into a searchable timeline with calendar and anniversary views, a mood-colored memory river, and monthly writing cadence.
- Added private Insights with mood terrain, mood and monthly charts, writing rhythms, tag patterns, streaks without guilt, and an aggregate-only SVG year keepsake.
- Added reduced-motion and low-end rendering behavior, a skip-friendly loading ritual tied to real readiness, and responsive journal interaction details.
- Improved route-level chart loading, offline precaching, browser coverage, setup and backup guidance, and mobile touch targets.

### Release checks

- Lint, unit tests (13 tests), production build, and end-to-end checks pass locally.
- Playwright: 6 passed and 2 mobile-project skips. Desktop and mobile screenshots are saved in artifacts/final.

## 1.3.0 · 2026-12-11

### Spatial scene and motion

- Replaced the noisy scene backdrop with a slow, pointer-responsive, multi-stop shader gradient that keeps the journal desk legible and grounded.
- Rebuilt the orbiting journals as layered cloth covers and paper blocks, with an embossed detail and a calmer hover response.
- Added bounded, damped scene rotation and demand rendering when reduced motion is enabled. The scene no longer changes the page-wide cursor.
- Kept Lenis and GSAP ScrollTrigger in sync across route changes, with an immediate route reset and a post-render trigger refresh.

### Archive and Atlas

- The Archive now plots twelve consecutive months, including quiet months, and can switch between page and word counts. The range follows the latest writing period when the archive is older than a year.
- Atlas selection now highlights a node without recreating the force graph, so manual node placement remains in place.
- Escaped user-authored graph text in chart tooltips, added chart descriptions, and made empty Atlas searches recoverable with one action.

### Release checks

- `npm run build` succeeds, including TypeScript and the Vite production bundle.
- Local test suites were not run separately. GitHub Actions runs the unit and integration tests before deployment and package publication.

## 1.2.1 · 2026-12-11

- Corrected the 3D scene's radial glow so its center light renders consistently.
- Raised ambient and directional light and brightened the journal covers, page block, and desk surface so the collection reads clearly in the dark theme.
- Kept the scene low motion and the palette restrained while improving contrast.

## 1.2.0 · 2026-12-11

### What changed

- Reframed the home page as a writing desk with a clear path to today's page, quick capture, a daily reflection, notebooks, recent entries, memories, and active work.
- Reworked the shared palette, navigation wordmark, notebook covers, editor surface, and charts into a quieter ink, paper, and clay visual system.
- Simplified the Three.js home scene around the journal and its real local collection. Reduced rotation, particles, and metallic effects; disabled wheel zoom so it does not compete with page scrolling.
- Updated the larger Observatory, Atlas graph, Archive cadence chart, and first-open sequence to match the new design.
- Kept Lenis and GSAP ScrollTrigger while respecting operating-system reduced-motion settings in addition to the in-app preference.

### Workflow improvements

- “Write today's page” reopens an entry already created for today instead of creating a duplicate.
- Daily reflections are escaped as text before they are saved. A failed save shows a message and leaves the draft in the editor.
- Empty home sections now offer a relevant next step, and home customization explains what each section displays.

### Release checks

- `npm run build` succeeds, including the TypeScript build and Vite production bundle.
- GitHub Actions unit and integration tests, production build, Pages deployment, and npm/container publishing succeeded for `c306aa9`.
- Local Vitest and Playwright suites were not rerun separately.
- Published site: https://i-akshat.github.io/Sovereignty/
- Public deployment and package publication completed for `v1.2.0`.
