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

## Long-term world and client development

- Keep the Three.js production client working while developing the Unreal client in `experiments/engine-evaluation/unreal`. Engine clients consume authoritative simulation results through documented contracts.
- Prefer appropriately licensed, established engine capabilities and reusable assets. Record provenance before incorporating external material.
- Preserve flat maps and explicit topology. Spherical cells have variable adjacency. Keep physical and presentation scales separate.
- Extend shared capabilities before adding mode-specific duplicates. Validate declarative definitions and keep executable rules in the engine.
- Preserve approved visuals. Compare matched views and inspect ground-level quality alongside strategic views.
- For bounded changes, run deterministic tests, check relevant native builds and visual evidence, document limitations, and commit verified work. Keep deployment and production changes subject to existing release gates.
- Use `docs/world-foundation.md` and `docs/capability-registry.json` for the current implementation and reproducible workflows.

- Extend `GeographyConfig` and shared world-space sampling for physical geography. Preserve scenario terrain IDs and gameplay legality. Validate flat and spherical sampling and keep visual presets opt-in pending artistic approval. See `docs/layered-geography.md`.

## Acquisition-first Unreal development

Before implementing a substantial capability, check existing HexLand code, native
Unreal facilities, official Epic samples and templates, mature open-source
projects, licensed free assets and plugins, then specialized AI tools. Build
custom systems when the alternatives leave a demonstrated gap or conflict
with HexLand's distinctive requirements.

Record the decision in the ecosystem capability registry with source, license,
engine and hardware compatibility, maintenance, integration cost, expected
time saved, and evidence. Keep entries brief and distinguish candidates from
working demonstrations and integrations. Verify licenses before committing
external content. Never purchase services or bypass access restrictions.

Prefer native components and data-driven editor tools where practical. Preserve
authoritative geography and gameplay boundaries, the working Three.js client,
and approved visual assets. Validate changes in a running scene and measure
the iteration loop. See `docs/unreal-ecosystem-registry.md` for decisions.

## Reference-driven visual development

For significant visual work, capture the current scene first and establish an
artistic target using the same composition. Record the seed, state hash,
geography, actual camera transform, projection, viewport, environment and
renderer settings. Keep original, target and implemented captures together.
Generated artwork is an illustration, never gameplay evidence.

Rank discrepancies by their impact on the integrated scene. Investigate existing
assets and mature tools, implement the highest-impact change, and capture the
same view again. Require independent visual review for acceptance when available.
A passing build alone cannot establish artistic quality. Record unresolved
issues and performance effects. Preserve approved assets until a human accepts
a replacement. See [the Art Bible](docs/art-bible/README.md) and
[the reference workflow](docs/broken-sky-workflow-review.md).

## Studio Playbook

Start significant visual work with [the Studio Playbook](docs/studio/PLAYBOOK.md).
Use its [quality gates](docs/studio/QUALITY-GATES.md) and record evidence in
[the experiment register](docs/studio/EXPERIMENTS.md). Keep lessons and metrics
current when the work supplies new evidence.

## Acquisition-first policy V2

For substantial general-purpose assets or systems, search mature implementations,
verify license and compatibility, acquire and execute the best candidates,
demonstrate them in HexLand, adapt them, then implement only the missing pieces.
If a candidate fails, investigate an alternative. Record a concise reason when
custom development is necessary. Routine small changes need no acquisition study.

Until alternatives have been evaluated, do not build generic vegetation, rocks,
buildings, props, terrain/water materials, locomotion, rigs, inventories,
placement algorithms, weather or NPC navigation from scratch. Adaptation and
optimization are encouraged. Preserve HexLand's authoritative rules and geography.
Track acquired, executed, integrated and adopted separately with evidence.
