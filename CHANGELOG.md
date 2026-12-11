# Changelog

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
