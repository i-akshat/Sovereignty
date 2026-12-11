# Phase 1 — Ink & Ember foundation

This review pack captures the persistent spatial foundation at the approved 390px mobile and 1440px desktop widths.

## Screenshots

| Surface | 390px | 1440px |
| --- | --- | --- |
| Home | [home-390.png](home-390.png) | [home-1440.png](home-1440.png) |
| Observatory | [observatory-390.png](observatory-390.png) | [observatory-1440.png](observatory-1440.png) |

## Renderer sample

| Viewport | FPS | Draw calls | Triangles | Geometries | Textures |
| --- | ---: | ---: | ---: | ---: | ---: |
| 390px | 45 | 30 | 2,168 | 30 | 0 |
| 1440px | 56 | 35 | 3,108 | 35 | 0 |

These are short Playwright Chromium runs in a desktop environment (390px is a mobile viewport emulation), not measurements from a physical phone. Raw readings are in [performance-390.json](performance-390.json) and [performance-1440.json](performance-1440.json).

## Verification

- `npm run build` — passed. Vite still reports large, separately loaded Three.js and ECharts vendor chunks.
- `npm test` — 10 tests passed.
- `npm run test:e2e` — 6 passed; 2 mobile-only skips for tablet and PWA checks.
- The E2E capture verifies that the WebGL canvas stays mounted from Home to Observatory and that a journal volume can be selected.

## Data migration

IndexedDB advances from version 1 to version 2 with one additive preference, `qualityTier` (default `auto`). Existing tables and indexes remain the same. Version 1 JSON backups still import; their settings receive the default. Journals, entries, attachments, and their stored content are unchanged.
