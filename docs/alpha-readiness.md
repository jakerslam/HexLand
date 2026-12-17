# Alpha readiness review

## Scope and evidence

This is a consolidation checkpoint. The private deployment, complete expansion parity, physical-device testing and professional art sign-off remain open. Ratings are provisional engineering judgments from the repository, tests, existing visual evidence and local alpha preview. They do not certify release readiness.

Scale 0 means absent, 1 experimental, 2 functional prototype, 3 integrated and usable, 4 alpha quality, 5 release-ready. Columns are functional completeness (F), rules fidelity (R), art (A), animation (M), integration (I), UX (U), performance (P), reuse (E), automated validation (V), human testing readiness (H). A dash means the dimension is inapplicable or has no meaningful assessment. A score of 3 or higher for rules does not imply official parity.

| System | F | R | A | M | I | U | P | E | V | H | Evidence and limitations |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Classic | 4 | 3 | 3 | 3 | 4 | 3 | 3 | 4 | 4 | 3 | [Manual](../apps/web/src/GameManual.tsx), [shortage tests](../packages/engine/test/productionShortage.test.ts), [desktop](visuals/alpha/desktop.png). Full parity audit pending. |
| Seafarers | 3 | 2 | 3 | 3 | 3 | 2 | 2 | 3 | 3 | 2 | [Scenario parity](seafarers-parity.md), [browser](assets/seafarers-validation/browser-desktop.json). Maps and several scenario rules are adaptations. |
| Cities & Knights | 3 | 2 | 3 | 2 | 3 | 2 | 2 | 3 | 3 | 2 | [Parity](cities-knights-parity.md), [500 simulations](assets/cities-knights-validation/simulation-500.json), [browser match](assets/cities-knights-validation/browser-match.json). Rare interactions remain unverified. |
| Buildings and walls | 3 | — | 3 | 2 | 3 | 3 | 2 | 3 | 3 | 2 | [Updated wall comparison](visuals/phase2/city-walls-after.png), [studio](visuals/phase2/city-walls-studio.png). Terrain and road connections still need gameplay review. |
| Improvement art | 3 | — | 3 | — | 3 | 3 | 4 | 3 | 3 | 3 | [Updated metropolis views](phase2-validation.md#evidence). Distinct architectural massing and regenerated illustrations are integrated. |
| Character library and cavalry | 3 | — | 3 | 2 | 3 | 2 | 2 | 3 | 3 | 2 | [Scale lineup](visuals/characters/combined-strategic.png), [architecture](character-architecture.md), [stress](visuals/characters/stress-metrics.json). Mounted tiers need closer visual comparison. |
| Robber and hideout | 3 | 3 | 3 | 3 | 3 | 3 | 2 | 3 | 3 | 2 | [Front](visuals/robbers/robber-front.png), [motion](visuals/robbers/recordings/bandit-motion.webm), [library](robber-character-library.md). Gait selection refined; new motion needs visual review. |
| Naval encounters and fortress | 3 | 2 | 3 | 2 | 3 | 2 | 2 | 3 | 3 | 2 | [Naval presentation](naval-presentation.md), [Seafarers parity](seafarers-parity.md). Scenario rules remain adapted. |
| Merchant and transport | 3 | 2 | 2 | 3 | 3 | 2 | 2 | 3 | 3 | 2 | [Phase II](phase2-validation.md) adds production wheels, draft horse, route sampling and inspection controls. Long trips remain abbreviated. |
| Terrain, water, clouds | 3 | — | 3 | 3 | 3 | 3 | 2 | 4 | 3 | 3 | [Ocean](ocean-rendering.md), [terrain](organic-terrain.md), [alpha preview](visuals/alpha/desktop.png). Day/night cloud tint and smoother noise added. |
| Persistent renderer | 3 | — | — | 3 | 3 | 3 | 2 | 4 | 3 | 2 | [Architecture](renderer-architecture.md), [alpha performance](visuals/alpha/performance.json). Long-run GPU memory and developed boards need measurement. |
| Onboarding and feedback | 3 | — | 3 | — | 3 | 3 | 3 | 3 | 3 | 3 | [Browser check](visuals/alpha/browser-check.json), [guidance test](../apps/web/test/contextualGuidance.test.ts). Local export only. |
| Private deployment | 2 | — | — | — | 2 | 2 | 3 | 3 | 2 | 1 | [Deployment guide](private-alpha.md). Build and local preview work; Access and hosting are unverified. |

## Visual review

The [Phase II comparison](phase2-validation.md) supersedes the earlier wall, architectural progression and transport observations below.

The walled-city runtime image shows thin fortifications that compete with roads. The improvement contact sheet has repeated roof shapes, so category color carries much of the distinction. The character lineup communicates scale, but knight tiers read similarly at strategic distance. The robber front view has a strong hood and sack silhouette. The local alpha desktop and mobile screenshots show the updated cloud shading and contextual setup guidance. The guidance originally overlapped the compass in the desktop review; the compass now moves above guidance.

These are selective reviews of existing screenshots and the local alpha board, not a complete fresh review of every asset or animation. No new Blender asset family was authored in this pass. Existing recordings remain useful references: [robber motion](visuals/robbers/recordings/bandit-motion.webm), [character studio](visuals/characters/studio-motion.webm), [fleet and knight](visuals/cities-knights/recordings/fleet-and-knight-studio.webm), [construction](assets/monuments-validation/construction-transition.webm).

## Build and recovery

The [asset audit](visuals/alpha/asset-audit.json) reports 300 public files totaling 61,465,193 bytes, including 206 GLBs totaling 42,429,692 bytes. Exact duplicate content accounts for 1,974,328 bytes. Run `node scripts/alpha-asset-audit.mjs` to refresh it. The alpha build's main JavaScript is approximately 1.46 MB uncompressed and 435 KB gzip, plus a 153 KB asset-detail chunk. Studio JavaScript is omitted, while static public assets remain present.

The renderer now provides simplified buildings when a critical model fails to download and offers a reload control. A [failure check](../scripts/alpha-asset-failure-check.mjs) aborts the village model request and verifies that the board and recovery control appear. This covers a failed request, including a slow request that eventually fails. Long-running requests without a network error still depend on the browser timeout.

## Measurements

[Alpha performance](visuals/alpha/performance.json) uses low quality at 1280 × 800, five-second samples in headless Chrome with its default WebGL backend. The backend was not independently verified. Initialization includes navigation, loading and a three-second wait. Measured frame callbacks were about 60 FPS in all three scenes. Draw calls per frame were approximately 575 Classic, 1,127 Seafarers and 692 Cities & Knights. These short samples do not establish GPU frame time, sustained performance, or mobile performance.

The [earlier sample](assets/cities-knights-validation/performance.json) reported about 2 FPS with software WebGL. The different backend and scene conditions make that comparison unsuitable for attributing a speedup. Capture matched hardware/backend, camera, seed and scene before claiming a regression or gain.

## Rules review

The [Classic FAQ](https://www.catan.com/faq/catan) confirms that a sole recipient gets the remaining cards during a shortage. Classic now implements that exception, with tests for one and multiple recipients. Cities & Knights already handles the sole-recipient case. The manual now explains it.

[Seafarers FAQ](https://www.catan.com/faq/seafarers) and [Cities & Knights FAQ](https://www.catan.com/faq/cities-knights) remain the references for further fixtures. In particular, verify open-route loops and pirate restrictions, scenario-specific setup and scoring, metropolis transfers, progress-card edge cases, and invasion ties. See [Seafarers](seafarers-parity.md) and [Cities & Knights](cities-knights-parity.md) for the existing status. Simulation completion is evidence of liveness, not complete rules parity.

## Prioritized backlog

1. Configure and verify private Access on all hostnames; obtain real-device playtests and collect feedback.
2. Resolve critical Seafarers scenario gaps and verify Cities & Knights rare decisions against official rulebooks.
3. Measure developed boards and repeated reloads on a hardware GPU and physical mobile devices. Profile draw calls before batching or reducing detail.
4. Review robber relocation and knight motion at gameplay zoom, including the new gait switching. Inspect attachment transitions and terrain contact.
5. Improve wall height, gate readability and terrain contact; strengthen improvement building silhouettes and knight equipment distinctions.
6. Validate merchant relocation and wagon contact in actual scenes. Review naval wakes, sinking and fleet progression under sustained play.
7. Complete mode-specific lazy loading and remove unused studio assets from alpha distribution. Current initial bundle remains large.
8. Expand touch tests to placement, trade, knight decisions and save/reload. Test audio unlock and slow networks.
9. Use the [Traders & Barbarians inventory](traders-barbarians-readiness.md) after the preceding blockers are addressed.
