# HexLand

HexLand is a local-first virtual board game whose current base rules are Classic Catan. The game uses a seeded 19-hex island, a desert and robber, dice-based production, bank and port trading, development cards, and the standard ten-point win condition. The former HexLand rules are retained as a starting point for the later custom fork.

## Run

Requires Node.js 20+ and pnpm.

```sh
pnpm install
pnpm dev
```

Run a reproducible AI match or opening ledger:

```sh
pnpm sim 10 50000
pnpm --filter @hexlands/simulator exec tsx src/opening-audit.ts
```

`pnpm build` builds all workspaces. `pnpm typecheck` checks TypeScript.

## Packages

- `packages/world`: canonical hex graph and seeded terrain/token generation.
- `packages/content`: versioned Catan rules and game data.
- `packages/engine`: authoritative state, inventory, legality, dice, robber, ports, cards and scoring.
- `packages/ai`: chooses commands through the engine.
- `packages/renderer`: read-only Three.js board and selection.
- `apps/web`: browser game, local saves and game interface.
- `apps/simulator`: headless AI games and reproducible opening reports.

## Rules and fork

Classic Catan v1 is the only ruleset wired to the active game. Its values are in [`packages/content/rulesets/catan-classic-v1.json`](packages/content/rulesets/catan-classic-v1.json). The earlier HexLand rule values remain in [`packages/content/rulesets/foundational-v0.2.json`](packages/content/rulesets/foundational-v0.2.json), including center settlements, interior roads, lakes, water and modified generation. Switching between them needs a future ruleset adapter because their production and turn systems differ.

The full mechanic/status record is in [`docs/physics/laws-and-ruleset.md`](docs/physics/laws-and-ruleset.md). The seed 42851 opening ledger is in [`docs/catan-opening-audit-42851.md`](docs/catan-opening-audit-42851.md).
