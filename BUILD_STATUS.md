# Sovereignty · Build status

Updated 2026-12-12 · version 1.4.0 released

## Product changes

- Reframed Sovereignty around a warm, local-first diary with a custom ink, paper, and ember visual system.
- Added an optional local passphrase vault. Diary contents use Web Crypto AES-GCM with a PBKDF2-derived key. Existing entries migrate transactionally; encrypted backups can be exported and restored. Lost passphrases cannot be recovered.
- Added a writing mood ritual, a timeline/archive with anniversary and calendar views, private insights, mood terrain, ECharts summaries, and an aggregate-only SVG year keepsake.
- Added a real-readiness loading ritual, auto-lock behavior, better reduced-motion and low-quality paths, improved mobile editing targets, and a visible static scene fallback.
- Uses a single persistent React Three Fiber canvas with Three.js, GSAP ScrollTrigger, and Lenis. Apache ECharts is split into route-level chart modules. The custom ShaderGradient-inspired GLSL remains focused on the journal desk.

## Verification

- Lint: passed.
- Unit tests: passed, 13 tests across 3 files.
- Production build: passed. Vite reports one known large Three.js chunk at 1,141 KB raw / 319 KB gzip; the separate canvas renderer is 449 KB / 153 KB gzip. ECharts routes are split into smaller chart chunks.
- PWA build: 56 precache entries, about 3.0 MB.
- End-to-end checks: passed, 6 tests; 2 mobile-project cases are intentionally skipped. The suite covers journal, archive, insights, lock/unlock, responsive overflow, and offline shell behavior.
- Captured desktop (1440px) and mobile (390px) screenshots and renderer metrics in local artifacts/final.
- Browser scene metrics: 55 fps desktop (35 draw calls, 3,108 triangles) and 60 fps mobile (30 draw calls, 2,168 triangles); both reported 0 textures.

## Package and deployment

- Package version: 1.4.0 in package.json and package-lock.json.
- Release notes: CHANGELOG.md.
- [GitHub release v1.4.0](https://github.com/i-akshat/Sovereignty/releases/tag/v1.4.0) includes the npm tarball and static web bundle.
- Local copies: i-akshat-sovereignty-1.4.0.tgz and sovereignty-v1.4.0-web.zip.
- GitHub Pages deployment, GitHub Packages publication, and the GHCR container image all completed successfully through GitHub Actions.
- Published site: https://i-akshat.github.io/Sovereignty/.

## Local-first limits

- Data remains in this browser and does not sync unless the user exports and imports a backup.
- The vault protects stored journal text while locked. Device access, browser extensions, or script injection can expose text while unlocked; some non-content metadata remains readable locally.
- Losing the passphrase makes encrypted content unrecoverable. Shared and collaborative visibility needs a backend; public static exports are not password-protected.
