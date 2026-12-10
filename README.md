# Hexlands

An original, local-first hex strategy game foundation. The first slice establishes a seeded world graph, data-driven rules, a command-based engine, a basic AI and a Three.js browser board.

## Run

Requires Node.js 20+ and pnpm.

```sh
pnpm install
pnpm dev
```

## Packages

- `packages/world`: hex geometry, topology and seeded maps.
- `packages/content`: initial resources, terrain and ruleset.
- `packages/engine`: serializable authoritative game state and validated commands.
- `packages/ai`: simple legal-action controller.
- `packages/renderer`: Three.js world view.
- `apps/web`: local browser game.
- `apps/simulator`: headless Node runner.

Run one or more AI games with `pnpm sim -- 10`. `pnpm build` builds all workspaces. `pnpm typecheck` checks TypeScript.

## Current capabilities

Seeded maps, radius 2–4 boards, starting settlements, resource production, road/village/city commands, bank trade, turn progression, simple AI turns, local save/resume and responsive game HUD.

## Known limitations

The browser game is an early playable slice. Multiplayer trade, true player setup placement, full spectator controls, replay/migration, IndexedDB, AI strategy profiles and Simulation Lab visualizations are not implemented. The initial AI and economy need measured balancing.
