# Changelog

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
- Unit and browser tests were not rerun for this release preparation.
- Public deployment and package publication have not been triggered.
