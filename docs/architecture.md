# Architecture

Hexlands is a local-first TypeScript monorepo. The game engine owns serializable state and applies validated commands. The browser and headless simulator use the same engine and AI package.

## Boundaries

- `world`: axial hex generation, canonical nodes, connections and terrain/deposits.
- `content`: versioned rules and data-driven costs, production thresholds and visual definitions.
- `engine`: player state, starting setup, production, legality, commands, turns and victory.
- `ai`: selects commands exposed by the engine; AI cannot mutate state.
- `renderer`: Three.js view of read-only map/game state.
- `apps/web`: menu, setup, HUD, local save, interaction and responsive layout.
- `apps/simulator`: Node entry point using the same engine and controllers.

The dependency direction is world/content → engine → AI/renderer → applications. The world and engine do not import React, Three.js, browser storage, clocks or networking. Commands return a new state and structured validation failure, so rejected actions cannot partially apply.

## World model

Tiles use axial `(q,r)` coordinates. Hex centers and corners receive integer lattice IDs; shared vertices therefore resolve to one graph node. Connections are stored independently from built roads. Each tile contains terrain and an extensible array of resource deposits. Seeded random generation is isolated from game progression.

## State and saves

`GameState` is plain serializable data: seed, ruleset version, world, players, structures, roads, per-settlement production credits, turn and history. The web shell stores a snapshot locally and resumes it. Production is integer based: productivity × structure level × center multiplier is added to a per-settlement/deposit credit balance, then converted at the configured threshold.

## Current limits

This is an initial working foundation, not the full proposed game. Player-to-player trade, save migration/replay, richer AI planning, simulation charts, IndexedDB, and full spectator playback remain future work. Center production balance and generated terrain distribution need simulation-based review.
