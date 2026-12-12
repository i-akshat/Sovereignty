# Sovereignty · Build status

Updated 2026-12-12 · version 2.0.1 release candidate

## Product changes

- Recentered the experience on a private-first local diary. A new diary opens without an account or password; optional on-device encryption is available in Preferences.
- Added a local reader for entries explicitly marked Public and made static HTML export the deliberate path for sharing.
- Reworked the diary editor, home page, archive, navigation, and spatial scenes in the Ink & Ember direction.
- Continued the React Three Fiber / Three.js, custom GLSL, GSAP ScrollTrigger, Lenis, and Apache ECharts stack. UI references informed interaction and composition rather than being copied wholesale.
- Added a safe additive Dexie v5 migration for optional atmosphere fields and re-encryption of those fields in encrypted diaries.
- Changed the PWA update mode to activate new app shells automatically, so returning browsers do not stay pinned to a stale password setup screen.

## Verification

- `npm run lint`: passed.
- `npm test`: passed, 13 tests across 3 files.
- `npm run build`: passed, including TypeScript and PWA output.
- Vite warns about the 1,147 KB minified Three.js vendor chunk (321 KB gzip); the canvas renderer is a separate 449 KB chunk (153 KB gzip).
- PWA output precaches 61 files (about 3.06 MB).
- Playwright was attempted but could not launch: the Chromium binary is absent and DNS cannot reach its official download host. The local server also times out from the browser sandbox, so current visual screenshots are unavailable.

## Package and deployment

- `package.json` and `package-lock.json` target version 2.0.1.
- A push to `main` triggers GitHub Pages deployment and the GitHub Packages / GHCR publishing workflow after CI checks.
- The current Pages address is https://i-akshat.github.io/Sovereignty/.

## Local-first limits

- Diary data stays in this browser unless the user exports it. Browser storage is not encrypted unless optional encryption is enabled.
- A lost optional encryption passphrase cannot be recovered. Browser extensions or malicious code running in the profile can access pages while the diary is open.
- The Public reader is local to this device. Sharing online requires hosting the exported HTML yourself; unlisted files are not protected by authentication.
