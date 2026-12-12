# Sovereignty

**A private-first diary that belongs to you.** Sovereignty is a place to write daily pages, keep memories, and choose which entries to share. It runs locally in your browser, with no account, backend, or API key. A new diary opens without an app password; on-device encryption is optional.

## The workspace

1. **Diary** — Keep separate notebooks, write in the rich editor, use one of 11 editable templates, and organize pages with dates, moods, tags, milestones, attachments, and links. Writing saves locally as you go, with recovery for interrupted drafts.
2. **Library** — Collect reading, research, ideas, and documents in nested collections. Add tags, properties, files, and links between related items.
3. **Atlas** — Explore connections between everyday journal pages, library notes, and projects in a keyboard-browsable ECharts graph or searchable index.
4. **Archive** — Revisit the calendar, anniversaries, writing cadence, and a scroll-driven Three.js river of memory. Keepsake pages remain outside the everyday archive.
5. **Studio** — Keep projects, goals, milestones, and tasks together with List, Board, Timeline, Deadlines, and Goals views.
6. **Insights** — Read private writing rhythms, mood patterns, recurring tags, and a year in review. Save the annual summary as a shareable SVG that contains aggregate counts, never entry text.
7. **Keepsakes** — Move selected pages into a quieter room. They disappear from everyday search, timeline, and public exports.

8. **Public pages** — Mark individual entries Public to collect them in this device’s reader. Export a standalone HTML edition to host or share. The app never uploads pages automatically.

## A writing place, not a dashboard

- The home page centers today's writing, recent pages, and your notebooks. A persistent React Three Fiber canvas hosts the Three.js desk and memory scenes; the opening and page scroll choreograph the camera and diary cover.
- GSAP ScrollTrigger drives the scene and editorial sections, with Lenis smooth scrolling synced to the GSAP ticker. Motion respects the reduced-motion setting and operating system preference.
- A hand-written GLSL atmosphere shifts gently with theme and pointer position. Scene quality adapts to device performance, with static layouts when WebGL is unavailable or disabled.
- Apache ECharts is used for the Atlas and personal writing history, with the specific chart modules loaded only when those views are opened.
- Warm paper and ink themes, five muted accent colors, and bundled Newsreader, Cormorant Garamond, Inter, and JetBrains Mono type support offline reading and writing.
- Search, quick capture, keyboard shortcuts, adjustable home sections, focus mode, and mobile thumb navigation keep common actions close.
- The visual language pairs tactile editorial paper and marked-up writing surfaces with a luminous, spatial diary scene. Custom UI compositions take cues from Redquill, Xenolex, React Bits, Kokonut UI, and Watermelon UI; no template is copied wholesale.

## Privacy and sharing

- Entries are private by default and stored in this browser’s IndexedDB. A new diary needs no account and no main-app password. Local browser storage is not encrypted unless you enable optional encryption in Preferences.
- Optional encryption uses Web Crypto AES-GCM and PBKDF2. Only an encrypted diary asks for its existing passphrase when reopened. A lost passphrase cannot be recovered.
- “Public” makes an entry visible in the local reader and eligible for a static export. To let anyone reach it online, export the HTML edition and host or send that file yourself. Sovereignty does not publish it for you.
- “Unlisted” export names are difficult to guess, not protected by authentication. An unlisted static page can be read by anyone who obtains the file or URL.
- The app works offline as a Progressive Web App. Its service worker caches application files, not journal contents. Back up before clearing browser data or moving to another device.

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

The current package version is **2.0.0**. Pushing to `main` runs the test/build pipeline, deploys GitHub Pages, and publishes the package and container image. Version tags also trigger the package workflow.

- GitHub Pages: <https://i-akshat.github.io/Sovereignty/>
- Container image: `ghcr.io/i-akshat/sovereignty`
- npm package: `@i-akshat/sovereignty` on GitHub Packages

See [CHANGELOG.md](CHANGELOG.md) for release notes and [BUILD_STATUS.md](BUILD_STATUS.md) for the latest local verification record.

## Design and technology references

- [React Three Fiber](https://github.com/pmndrs/react-three-fiber) and [ShaderGradient](https://github.com/ruucm/shadergradient) informed the stateful Three.js scene and authored shader atmosphere.
- [Apache ECharts](https://echarts.apache.org/) powers the writing and connection charts.
- [React Bits](https://reactbits.dev/), [Kokonut UI](https://kokonutui.com/), and [Watermelon UI](https://ui.watermelon.sh/) informed interaction and page-composition choices.
- [Xenolex](https://xenolex.netlify.app/) and [Redquill](https://redquilll.netlify.app/) informed the spatial opening and tactile editorial writing surfaces.

## License

MIT. See [LICENSE](LICENSE).
