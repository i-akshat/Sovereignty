# Sovereignty

**A private journal and personal archive that belongs to you.** Sovereignty brings daily writing, collected notes, memories, and ongoing projects into one calm workspace. It runs locally in your browser, with no account, paid backend, or API key.

## The workspace

1. **Journal** — Keep separate notebooks, write in the rich editor, use one of 11 editable templates, and organize pages with dates, moods, tags, milestones, attachments, and links. Writing saves locally as you go, with encrypted recovery for interrupted drafts.
2. **Library** — Collect reading, research, ideas, and documents in nested collections. Add tags, properties, files, and links between related items.
3. **Atlas** — Explore connections between everyday journal pages, library notes, and projects in a keyboard-browsable ECharts graph or searchable index.
4. **Archive** — Revisit the calendar, anniversaries, writing cadence, and a scroll-driven Three.js river of memory. Keepsake pages remain outside the everyday archive.
5. **Studio** — Keep projects, goals, milestones, and tasks together with List, Board, Timeline, Deadlines, and Goals views.
6. **Insights** — Read private writing rhythms, mood patterns, recurring tags, and a year in review. Save the annual summary as a shareable SVG that contains aggregate counts, never entry text.
7. **Keepsakes** — Move selected pages into a quieter room. They disappear from everyday search, timeline, and public exports, and remain encrypted with your journal.

## A writing place, not a dashboard

- The home page centers today's writing, recent pages, and your notebooks. A single persistent Three.js canvas carries the home desk, Observatory, Archive, and Insights scenes.
- The archive and annual review use GSAP ScrollTrigger, with Lenis smooth scrolling synced to the GSAP ticker. Both defer to the reduced-motion setting and operating system preference.
- A hand-written GLSL atmosphere shifts gently with theme and pointer position. The Three.js scenes use instanced geometry, measured lighting, low-power rendering, and static layouts when WebGL is unavailable or disabled.
- Apache ECharts is used for the Atlas and personal writing history, with the specific chart modules loaded only when those views are opened.
- Warm paper and ink themes, five muted accent colors, and bundled Newsreader, Cormorant Garamond, Inter, and JetBrains Mono type support offline reading and writing.
- Search, quick capture, keyboard shortcuts, adjustable home sections, focus mode, and mobile thumb navigation keep common actions close.

## Your local key and its limits

- On first use, create a local passphrase. Sovereignty derives an AES-256-GCM key with PBKDF2-HMAC-SHA-256 (600,000 iterations) through Web Crypto. The passphrase and derived key are never sent to a server; the active key stays in memory while the journal is open.
- Private fields are encrypted in IndexedDB. Record IDs, dates, and enough structure for sorting and navigation remain readable on this device. The first setup stages encrypted copies before replacing old records, so an interrupted migration leaves the original pages intact.
- The journal locks when the tab or window loses focus, when the page is hidden, after 15 minutes without activity, or when you lock it yourself.
- A forgotten journal passphrase cannot be recovered. Create a separate sealed backup and keep its passphrase somewhere you control. **Readable JSON exports are unencrypted** and should be stored like a document containing your journal.
- This protects stored browser data while locked. It cannot protect pages from malicious code or an extension running in the same browser, someone using the device while the journal is open, or data exposed by a compromised device. No server stores or recovers your key.
- The app works offline as a Progressive Web App. Its service worker caches application files, not the private IndexedDB contents. Browser storage can still be cleared by the browser or operating system; back up before clearing site data or moving to another device.
- Static publishing requires choosing the items to export. Vaulted pages are excluded. Unlisted editions use an unguessable URL and are not password protected.

## Develop

```bash
npm install --legacy-peer-deps
npm run dev          # Start the local app
npm run lint         # TypeScript check
npm test             # Vitest unit and integration checks
npm run test:e2e     # Playwright browser checks
npm run build        # Production bundle in dist/
```

## Release and deployment

The current package version is **1.4.0**. GitHub Actions builds the npm package and container image when a version tag is published; GitHub Pages deploys from `main`.

- GitHub Pages: <https://i-akshat.github.io/Sovereignty/>
- Container image: `ghcr.io/i-akshat/sovereignty`
- npm package: `@i-akshat/sovereignty` on GitHub Packages

See [CHANGELOG.md](CHANGELOG.md) for this release's changes and [BUILD_STATUS.md](BUILD_STATUS.md) for the local verification record.

## License

MIT. See [LICENSE](LICENSE).
