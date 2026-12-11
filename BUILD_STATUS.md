# Sovereignty · Build status

Updated 2026-12-11 · version 1.2.1 prepared locally

## Product and visual changes

- Home now prioritizes the daily page and reflection, with recent writing and notebooks close by. Projects, tasks, memories, and reference notes remain available as optional home sections.
- A restrained Three.js journal scene replaces the previous full-screen cosmic composition. The Observatory keeps the larger interactive view and an accessible 2D fallback.
- Corrected the scene's radial glow and raised lighting and book contrast so the journal is readable in the dark theme.
- Shared colors, cover art, navigation, editor surfaces, and charts use an ink, paper, and clay palette.
- Lenis and GSAP ScrollTrigger remain in place. App and operating-system reduced-motion settings disable smooth scrolling, reveal animations, and 3D motion.
- Daily-page shortcuts reopen today's entry when one already exists. Reflections are saved as escaped text, with an error message that preserves the draft after a failed save.

## Stack

React 19, TypeScript, Vite 6, Tailwind CSS 4, React Router 7, Dexie/IndexedDB, Zod, TipTap, Three.js, React Three Fiber, Drei, GSAP, ScrollTrigger, Lenis, Apache ECharts, Lucide, and `vite-plugin-pwa`.

## Local build

- `npm run build`: **passed** after the scene visibility update. This includes `tsc -b` and the Vite production build.
- Local Vitest and Playwright suites were not rerun separately.
- GitHub Actions runs the unit and integration tests, production build, Pages deployment, and npm/container publication for pushed releases.
- Vite reports large minified chunks for Three.js and ECharts (about 1.13 MB each). Those libraries load through route-level chunks; the warning is informational.
- The build generates 62 PWA precache entries, totaling about 3.8 MB.

## Release and deployment

- Package version: `1.2.1` in `package.json` and `package-lock.json`.
- Release notes: [CHANGELOG.md](CHANGELOG.md).
- Local npm tarball: `i-akshat-sovereignty-1.2.1.tgz`.
- Local static bundle: `sovereignty-v1.2.1-web.zip`.
- GitHub Pages: `https://i-akshat.github.io/Sovereignty/`.
- GitHub Packages: `@i-akshat/sovereignty` and `ghcr.io/i-akshat/sovereignty` via `.github/workflows/package.yml`.
- Netlify settings are in `netlify.toml`.
- GitHub Pages and GitHub Packages publish from the main branch and version tags.

## Local-first limits

- Data stays in this browser and does not sync between devices unless the user exports and imports a backup.
- Shared and collaborative visibility modes need a backend.
- Unlisted static exports use an unguessable URL, not password protection or server-side access control.
