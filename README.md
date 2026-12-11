# Sovereignty

**A private journal and personal archive that belongs to you.** Sovereignty brings daily writing, collected notes, memories, and ongoing projects into one calm workspace. It runs locally in your browser, with no account, paid backend, or API key.

## The workspace

1. **Journal** — Create separate notebooks, write with the rich text editor, use one of 11 editable templates, and keep entries organized with dates, tags, favorites, milestones, attachments, and links. Changes save locally as you write, with recovery for interrupted drafts.
2. **Library** — Collect notes, reading, research, ideas, and documents in nested collections. Add tags, properties, files, and links between related items.
3. **Atlas** — Explore the connections between journal entries, library notes, and projects in an interactive ECharts graph or a searchable list.
4. **Archive** — Browse a calendar and timeline, revisit entries from this day in earlier years, and see your writing cadence over time.
5. **Studio** — Keep projects, goals, milestones, and tasks together with List, Board, Timeline, Deadlines, and Goals views.

## Writing-first design

- The home page centers today's writing, recent pages, and your notebooks. The Three.js scene shows the journals and notes kept on your device; drag to turn it or choose the 2D list when WebGL is unavailable.
- GSAP ScrollTrigger adds small chapter transitions. Lenis smooths desktop scrolling, and the app follows both its reduced-motion setting and the operating system preference.
- The Observatory offers a larger 3D map. The Atlas and Archive use ECharts for connected notes and writing history.
- Warm paper and ink themes, five muted accent colors, and bundled Newsreader, Cormorant Garamond, Inter, and JetBrains Mono fonts work offline.
- Search, quick capture, keyboard shortcuts, adjustable home sections, focus mode, and mobile thumb navigation keep common actions close.

## Private by default

- Journals, entries, notes, projects, and preferences live in browser IndexedDB (`sovereignty_universe_v1`) through Dexie and Zod.
- The app works offline after installation as a Progressive Web App. Its service worker caches the application shell, never the private IndexedDB contents.
- Back up or move your archive with JSON Export & Import in **Preferences**.
- Static publishing requires selecting the items to export. Private items are excluded. Unlisted editions use an unguessable URL and are not password protected.
- Cross-device sync and shared or collaborative editing require a backend and are not part of this local-only release.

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

The current prepared version is **1.2.0**. GitHub Pages and Netlify deployment settings are included. `.github/workflows/package.yml` builds the npm package and container image when a version tag is published.

- GitHub Pages: <https://i-akshat.github.io/Sovereignty/>
- Container image: `ghcr.io/i-akshat/sovereignty`
- npm package: `@i-akshat/sovereignty` on GitHub Packages

See [CHANGELOG.md](CHANGELOG.md) for this release's changes and [BUILD_STATUS.md](BUILD_STATUS.md) for the local build record.

## License

MIT. See [LICENSE](LICENSE).
