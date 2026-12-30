# Hexlands development guide

- `packages/world` owns axial geometry, graph topology, and seeded world generation.
- `packages/engine` owns all authoritative game state and validated commands; keep it independent of browser APIs and rendering.
- `packages/ai` chooses engine actions but never mutates state directly.
- `packages/renderer` renders read-only engine/world data and owns Three.js presentation only.
- `packages/content` contains versioned rules and balancing values.
- `apps/web` composes the game UI. `apps/simulator` runs the same engine without a browser.
- Dependencies flow toward the engine: web/simulator may consume all packages; AI consumes engine/world; engine consumes world/content; world and content stay independent.
- Keep the current playable loop small. Record future ideas in `docs/roadmap.md` rather than presenting unfinished mechanics as working controls.
- Authoritative randomness is seeded. All mutations go through `dispatch` and invalid actions leave state unchanged.
- Before adding gameplay UI, inspect the [shared capability registry](docs/shared-gameplay.md) and extend the canonical components where possible. Keep rules in the engine.
- Use progressive disclosure. Show immediate decisions and prerequisites, retain access to temporarily unavailable actions, and put advanced controls in optional views.
- Prefer world selection and contextual actions alongside HUD access. All entry points must use the same command mapping and engine validation.
- Document independent implementations with their necessary rule differences, why shared primitives are insufficient, maintenance costs, and compatibility implications. Validate changes across modes and desktop/mobile.

- New functionality must preserve existing artistic quality unless a demonstrably superior replacement has been implemented and approved. Before substantial visual changes, capture the baseline and compare matching seeds, camera angles and lighting. Keep approved implementations available until human artistic approval. Technical simplification alone does not establish visual improvement.
- Optional environmental effects must fail gracefully without blocking gameplay loading. Record visual evidence and unresolved regressions in the graphical quality registry.
- For visual work, follow Progressive Visual Development in the [Studio Playbook](docs/world-art-studio.md#studio-playbook--progressive-visual-development). Record matched evidence and approval status in the [quality registry](docs/graphical-quality-registry.md). Disciplines can advance independently.
- AutoDev should select one primary PVD discipline per pass, preserve a baseline, use existing assets where suitable, and record matched captures, cost and review status. Keep unapproved effects opt-in and carry unresolved findings into the next pass.

## Long-term world and client development

- Keep the Three.js production client working while developing the Unreal client in `experiments/engine-evaluation/unreal`. Engine clients consume authoritative simulation results through documented contracts.
- Prefer appropriately licensed, established engine capabilities and reusable assets. Record provenance before incorporating external material.
- Preserve flat maps and explicit topology. Spherical cells have variable adjacency. Keep physical and presentation scales separate.
- Extend shared capabilities before adding mode-specific duplicates. Validate declarative definitions and keep executable rules in the engine.
- Preserve approved visuals. Compare matched views and inspect ground-level quality alongside strategic views.
- For bounded changes, run deterministic tests, check relevant native builds and visual evidence, document limitations, and commit verified work. Keep deployment and production changes subject to existing release gates.
- Use `docs/world-foundation.md` and `docs/capability-registry.json` for the current implementation and reproducible workflows.

- Extend `GeographyConfig` and shared world-space sampling for physical geography. Preserve scenario terrain IDs and gameplay legality. Validate flat and spherical sampling and keep visual presets opt-in pending artistic approval. See `docs/layered-geography.md`.
