# Roadmap

Classic Catan is the base game. The archived HexLand foundation is the starting point for the later custom fork, not a second mode in the current UI.

1. Complete and verify the Classic Catan play loop in the browser and headless simulator.
2. Improve AI decisions using only legal engine commands; review game length and seat balance with reproducible seeds.
3. Improve readable board information for number tokens, ports, robber blocks, resource production and player scoring.
4. Add versioned save migration and replay compatibility across ruleset versions.
5. Build a ruleset selection/adapter path before making the archived HexLand fork playable. Keep physics and canonical graph laws shared.
6. Reintroduce approved HexLand deviations one at a time through rules/content configuration: center settlements, interior roads, lakes, water and modified world generation.
7. Explore additional world shapes, online play and shared-world features after the local Classic game is reliable.

These are future tasks, not controls that currently work. Combat, accounts and monetization remain out of scope for the base game.

## Unreal world assembly priorities

The Unreal world assembly is experimental and remains separate from the
production Three.js client. The latest generated-region captures show three
high-impact gaps before any visual promotion:

1. Fix canopy scale and composition so a forest reads as mature woodland at
   strategic distance; validate ground contact and slope distribution.
2. Replace the pale, low-detail single ground treatment with resource-aware
   materials while keeping gameplay terrain IDs unchanged.
3. Assemble settlements, roads, coast/water and interaction objects from the
   same generated game state, then verify native placement and camera behavior.

The KayKit grass, bush and rock PCG integration is an experiment, not a
production asset decision. Keep it isolated until the complete generated
island is reviewed and the captures improve meaningfully. There is no separate
AutoDev priority file in this repository; this ranked list is the current
handoff for follow-on visual work.

## AI difficulty scope

New games currently offer Easy, Normal and Strong AI. All levels use the same rules and engine validation. Easy deliberately favors weaker legal opening and settlement choices; Normal uses the existing heuristic; Strong prioritizes city upgrades as an immediate victory point when near the endgame. Expert and Master remain future work until they have distinct multi-turn planning and measurable tournament results. Difficulty is independent from strategic personality; selectable personalities, opponent modeling and tournament tooling are not currently exposed as working controls.
