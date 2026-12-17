# HexLand

![HexLand main menu overlooking the miniature island](docs/assets/readme/hexland-main-menu.png)

HexLand is an early-stage, local-first 3D strategy board game for the browser. Its only playable ruleset is based on Classic Catan: settle a seeded 19-hex island, collect resources from dice rolls, build roads and cities, and reach 10 victory points.

## What you can play

- **New Game:** Choose 3 or 4 players, set how many seats are human, and let AI fill the remaining seats. Human players share one browser and take turns on the same device. Reuse a world seed to reproduce the board.
- **Continue:** Resume a compatible game saved in this browser. There is one local save slot; starting a new match or watching an AI match replaces that save. Older incompatible saves aren't migrated.
- **Watch AI Game:** Spectate a four-player AI match, inspect each seat's inventory and expected production, and control playback speed.
- **Classic mechanics:** Two-round opening placement, dice-based production, a finite resource bank, the robber, bank and port trades, development cards, Longest Road, and Largest Army.

**Current limits:** No online multiplayer or direct player-to-player trades. Bank and port exchanges are available. The archived [original HexLand rules](packages/content/rulesets/foundational-v0.2.json), including lakes, water as a resource, center settlements, and interior roads, are not selectable in the game. Lake art can still be previewed in the gallery.

See the [rules and implementation status](docs/physics/laws-and-ruleset.md) and [roadmap](docs/roadmap.md).

## Run locally

With Node.js 20+ and pnpm installed, run from the repository root:

```sh
pnpm install
pnpm dev
```

Open the local URL printed by Vite.

## Art Studio and galleries

Open **HexLand Art Studio** from the main menu to preview terrain, vegetation, buildings, roads, materials, and lighting with the same Three.js renderer used in the game. You can change the seed, camera, or scene composition, save local presets, capture a preview, and export scene settings as JSON. Studio fixtures are separate from saved matches; larger preview boards aren't playable maps.

The main menu also has focused terrain galleries and a **Village & City Gallery**. See the [Art Studio guide](docs/world-art-studio.md), [material library](docs/material-library.md), and [building art notes](docs/building-art.md).

## Tests and simulation

```sh
pnpm typecheck
pnpm build
pnpm --filter @hexlands/simulator test
pnpm sim 10 50000
pnpm --filter @hexlands/simulator exec tsx src/opening-audit.ts
```

The simulator runs the same game engine without a browser. `pnpm sim 10 50000` starts 10 AI matches at consecutive seeds beginning with 50000 and reports completion, scores, and AI diagnostics. The [opening audit](docs/catan-opening-audit-42851.md) documents one seeded opening.

## Repository layout

| Workspace | Responsibility |
| --- | --- |
| `apps/web` | React/Vite game UI, local saves, Art Studio, and galleries |
| `apps/simulator` | Headless AI matches, regression tests, and opening audits |
| `packages/world` | Canonical hex topology and seeded board generation |
| `packages/content` | Versioned rules, resources, and balance values |
| `packages/engine` | Authoritative game state, commands, legality, and scoring |
| `packages/ai` | Heuristic players that act through engine commands |
| `packages/renderer` | Three.js board rendering, picking, and art assets |

The active rules are in [`catan-classic-v1.json`](packages/content/rulesets/catan-classic-v1.json). A seed and command sequence make games reproducible within the same ruleset version; compatibility across versions is not guaranteed.

## Private alpha

See the [alpha readiness review](docs/alpha-readiness.md), [deployment guide](docs/private-alpha.md), and [Traders & Barbarians readiness inventory](docs/traders-barbarians-readiness.md). Build the local alpha with `pnpm --filter @hexlands/web run build:alpha`.
