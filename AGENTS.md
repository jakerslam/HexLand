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
