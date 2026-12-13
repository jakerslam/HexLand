# Architecture

HexLand is a local-first TypeScript monorepo. Classic Catan v1 is the current default ruleset. The browser and headless simulator use the same engine and AI.

## Package boundaries

- `packages/world`: axial hex geometry, canonical nodes and connections, and seeded map generation.
- `packages/content`: versioned ruleset JSON, resource and terrain metadata, and building values.
- `packages/engine`: serializable game state, resource bank, validated commands, turns, production, cards, robber, ports and victory.
- `packages/ai`: chooses engine commands; it does not mutate game state directly.
- `packages/renderer`: Three.js presentation and picking over read-only world and engine data.
- `apps/web`: new-game flow, HUD, construction and trade UI, local save, interaction, and responsive layout.
- `apps/simulator`: headless games and opening-economy reports using the same engine and AI.

Dependencies flow inward: web and simulator can consume the packages; AI consumes engine/world; engine consumes world/content; world and content stay independent. The engine does not import React, Three.js, browser storage, clocks or networking.

## World model

Tiles use axial `(q,r)` coordinates. Tile centers and corners have canonical IDs, so shared corners resolve to the same graph node. The graph contains both perimeter and interior connections, while the active ruleset decides which node and connection types can be built on. Each tile records terrain, an optional dice number and terrain deposit data. Classic Catan uses vertex settlements, perimeter roads, five resources and a single desert; the previous HexLand fork's center nodes, interior roads, lakes and water remain in its archived ruleset values.

## State, commands and saves

`GameState` holds the seed and ruleset version, world, player inventories, finite bank, structures, roads, ports, robber, development cards, dice-turn state, awards, ordered events, command log and seeded random state. `dispatch` validates a command before cloning and returning a new state. Invalid commands do not partially apply. Both people and AI use this path.

The browser stores a JSON snapshot locally. It resumes only a save with the current format and ruleset identifiers; incompatible saves are rejected with a prompt to start a new game. Save migrations are not implemented.

## Determinism and presentation

Equal seeds, ruleset versions and command sequences produce the same simulation outcomes. Animation, camera movement and spectator playback speed are presentation-only. The renderer receives state and world data and cannot authoritatively alter them.

## Current limits

Classic Catan v1 is the only ruleset wired to the active engine and UI. The old HexLand JSON preserves its former values but cannot yet be selected without adapting the engine's dice, production, resource and turn systems. Online multiplayer, save migration, richer AI strategy, and replay across ruleset versions remain future work.
