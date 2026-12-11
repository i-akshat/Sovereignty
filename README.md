# SOVEREIGNTY — The Personal Universe

A privacy-first, local-first personal digital universe for thinking, writing, remembering, organizing, and creating — without paid backends, accounts, or API credentials.

## The Five Connected Worlds

1. **Journal** — Multi-journal writing sanctuary with custom covers, icons, and accents; TipTap rich-text editor; 11 editable templates; pin/favorite/milestone/archive/duplicate/move; word count; debounced auto-save; crash-draft recovery; and full-screen focus mode.
2. **Library** — Personal knowledge archive with nested collections, nested sub-pages, 5 resource types (`note`, `document`, `idea`, `reading`, `research`), custom properties, tags, attachments, backlinks, and grid/list views.
3. **Atlas** — Interactive zoomable/pannable knowledge constellation connecting entries, library notes, and studio projects, paired with an accessible list-view alternative.
4. **Archive** — Chronological timeline, interactive monthly calendar, *On This Day* across previous years, and milestone/historical filtering.
5. **Studio** — Personal projects, goals with horizons and progress tracking, tasks, milestones, and List, Board, Timeline, Deadlines, and Goals views.

## Spatial Observatory & Design

- **Observatory 3D**: Lazy-loaded Three.js / React Three Fiber architectural orrery displaying your journal volumes, library crystals, and studio projects, with an automatic 2D Spatial Index fallback when WebGL is unavailable or disabled.
- **Themes & Typography**: *Obsidian Dark* and *Warm Parchment Light* themes, 5 accent palettes, and self-hosted offline fonts (`Newsreader`, `Cormorant Garamond`, `Inter`, `JetBrains Mono`).
- **PWA & Offline**: Installable Progressive Web App with Workbox service worker caching the application shell only (never private IndexedDB user data).

## Privacy & Local-First Architecture

- All journals, entries, notes, projects, and preferences live in your browser's **IndexedDB** (`sovereignty_universe_v1`) via Dexie and Zod validation.
- **Static Publishing**: Explicitly select `public` or `unlisted` items, review the exact export list, and download a standalone static HTML edition. Private items are strictly excluded.
- **Honest Limitations**:
  - Changes do not automatically sync across devices without a backend; use JSON Export & Import in **Preferences** to back up or transfer your universe.
  - `Shared` and `Collaborative` visibility levels are modeled in the schema for future backend expansion and are clearly labeled as unavailable in this local-only release.
  - `Unlisted` static exports rely on an unguessable slug rather than password protection or server-enforced access control.

## Development & Verification

```bash
npm install --legacy-peer-deps
npm run dev          # Start local dev server
npm run lint         # TypeScript typecheck
npm test             # Vitest unit & integration tests
npm run test:e2e     # Playwright desktop, tablet, mobile & offline PWA tests
npm run build        # Production bundle -> dist/
```

## Deployment & Packages

- **GitHub Pages**: Configured via `.github/workflows/deploy.yml` with dynamic `VITE_BASE_PATH` and `public/404.html` SPA fallback.
- **Netlify**: Configured via `netlify.toml` (`npm run build`, publish `dist/`, SPA fallback).
- **GitHub Packages (Container)**:
  ```bash
  docker pull ghcr.io/i-akshat/sovereignty:latest
  docker run -p 8080:80 ghcr.io/i-akshat/sovereignty:latest
  ```
- **GitHub Packages (npm)**: `@i-akshat/sovereignty` via `https://npm.pkg.github.com` (contains the prebuilt `dist/` static bundle).
