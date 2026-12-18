# Seafarers implementation and parity

Classic remains independently playable. The selectable presets are HexLand adaptations on a seeded archipelago, and do not reproduce all official maps or scenario rules.

| Mechanic | Status | Notes |
| --- | --- | --- |
| Ships and routes | Implemented | Owned endpoints, relocation of open ships, closed routes and pirate blocking. Single-settlement loops permit moving either adjacent ship; unanchored loops remain open. [Regression tests](../packages/engine/test/shippingLoops.test.ts). |
| Exploration | Implemented | Concealed land and discovery rewards; world contents are available to the local client. |
| Gold fields | Implemented | Choose available bank resources. |
| Pirate | Implemented | Relocation and theft from adjacent ship owners in applicable presets. |
| Naval warfare | Variant implemented | Pirate preset supports ship conversion, a moving fleet, fortress encounters and conquest. See limitations below. |
| Neutral villages | Implemented adaptation | Reserved nodes and persistent cloth connections. |
| Cloth | Implemented | Matching production numbers distribute finite cloth; two cloth score one point. |
| Wonders | Implemented adaptation | Five staged projects; integrated balance differs from the dedicated Wonders preset. |
| Configuration | Implemented | Presets and dependency-checked module switches in new-game setup. |
| Saves | Compatible additions | Optional fields preserve old games; legacy wonder balance remains the default for saves without a balance field. |

## Scenario coverage

The [official rulebook](https://www.catan.com/sites/default/files/2025-03/CN3083%20CATAN%E2%80%93Seafarers%20Rulebook%202025%20secured%20reduced.pdf) is the reference for tabletop scenarios.

| Official scenario | HexLand coverage |
| --- | --- |
| Heading for New Shores | Fixed land layout, number tokens, ports and starting markers from the 2025 diagram. Surrounding frame water is represented as sea cells. Overseas scoring is implemented. |
| The Four Islands | Official island outlines with seeded terrain, number discs and port placement. Overseas rewards are implemented; the surrounding frame is represented as sea cells. |
| The Fog Islands | Fixed visible islands, ports and starting markers; seeded concealed terrain and number discs, with discovery rewards. Local saves contain hidden tiles. |
| Through the Desert | Fixed land, ports and starting markers; first settlement in each marked region awards two points per player. |
| The Forgotten Tribe | Fixed island outlines with seeded constrained number placement, collectible VP tokens, development cards and relocatable ports. Port placement is available in Scenario objectives. |
| Cloth for Catan | Recommended diagram and eight village positions, three starting settlements, restricted robber/pirate, no longest-route award, finite production and end-of-turn depletion scoring. Variable setup shuffles mainland terrain and number discs, preserves island villages, and lets the starting player choose a 12 hex for the robber. |
| The Pirate Islands | Fixed terrain and number layout from the 2025 diagram, printed coastal starts, beachheads and fortresses, a central fleet circuit, seeded port types, and shortest nonbranching routes. Fleet resource choice is supported. The surrounding frame is represented by additional sea cells. |
| Wonders of Catan | Fixed land diagram, marker intersections, seeded port types, five free exclusive claims, individual costs, four stages, and strict lead/completion victory. Sea frame is represented by surrounding sea cells. The separate HexLand variant remains available. |
| New World | Seeded 42-hex frame with official terrain and disc counts, separated ports, player-specific home islands and one-point discoveries. Port placement is automatic; the official alternating player placement and free-form map editor remain unavailable. |

## Naval variant

The pirate preset assigns distinct fortress nodes, a seeded patrol path and a ten-point target requiring conquest. A player converts an eligible nearby ship with an eligible card, then connects a shipping route to their own fortress. The encounter compares warships on that route against a seeded roll and ends the turn. Success removes a defense; the final success converts the fortress into a settlement. Failure removes one or two route ships. Fleet encounters use the lower die and allow the entitled player to choose an available resource before production. Four-player victory cards can be converted; unspent victory cards count toward winning after conquest. The fixed scenario uses the 2025 setup and attack rules. Older saves may still contain unspent victory cards from the earlier variant.

## Architecture and limitations

`packages/content` owns presets and wonder balance. `packages/engine/src/navalScenario.ts` owns naval queries and state; dispatch validates and applies commands. AI uses those queries and the same commands. The renderer loads original Blender exports and keeps all visual motion presentation-only. The objectives panel exposes conversion and encounter actions. See [balance results](seafarers-balance.md) and [asset provenance](seafarers-assets.md).

Discovery updates elevation in the affected neighborhood and shares unchanged topology objects. The renderer still reinitializes on world identity changes. Physical geography and player knowledge separation remain incomplete. Fog is presentation-level concealment and is unsuitable as a security boundary for competitive multiplayer. Long-duration GPU memory validation, comprehensive performance measurements and official scenario parity remain open. Browser validation results are in `docs/assets/seafarers-validation/`.

The official [Pirate Islands rules](https://www.catan.com/sites/default/files/2025-03/CN3083%20CATAN%E2%80%93Seafarers%20Rulebook%202025%20secured%20reduced.pdf#page=16) specify one shortest, nonbranching route through a beachhead, three starting settlements, and no ordinary robber or route/army awards. The fixed map, printed starting sites, fleet circuit and scenario deck are implemented. Three-player games remove victory cards; four-player games treat them as knight conversions. [100 seeded matches](benchmarks/seafarers-balance/pirate-fixed-100.json) completed with zero resource-accounting violations. Sea cells around the printed frame remain available as presentation geography. Port positions are selected against the diagram and warrant further visual verification.

## Validation status

The production build and 123 automated tests passed. Playwright checked actual desktop and mobile setup clicks against saved engine state. An integrated all-AI browser match finished at round 51. The browser checks did not cover a complete human-controlled match or a pirate conquest.

The discovery profile in `docs/benchmarks/seafarers-balance/discovery-{before,after}.json` measures CPU dispatch, cloning, elevation, serialization and a process memory snapshot over 19 samples. Mean dispatch was about 1.49 ms before and 0.81 ms after. Concurrent workloads affected these measurements. They do not establish GPU performance or long-running memory stability. The renderer can still reinitialize when discovery changes world identity.

The pirate route-conversion and hidden victory scoring fixes improved the 100-game run from 9 to 78 completed games. The remaining 22 timed out with no resource-accounting violations. Seeds and event counts are in [the simulation report](benchmarks/seafarers-balance/pirate-beachheads-100.json). The scenario remains experimental pending its fixed map and full validation. See [balance results](seafarers-balance.md). The Blender assets and Studio previews are initial versions and still need the requested broader visual validation and polish.

## Recent validation

Cloth for Catan and New World each completed 100 seeded AI matches with zero resource-accounting violations. See [Cloth](benchmarks/seafarers-balance/cloth-official-100.json) and [New World](benchmarks/seafarers-balance/new-world-100.json). Wonders also completed 100 matches with zero resource-accounting violations after fixed port locations were added. [Report](benchmarks/seafarers-balance/wonders-official-100.json). Desktop and emulated mobile claim screenshots are in [evidence](evidence/). The original landmark models and Blender sources are documented in `assets/metadata/wonders-of-catan.json`.

Variable Cloth setup is available from the scenario selector. The mainland terrain and number discs are shuffled deterministically, with red numbers separated, while the village islands remain fixed. The starting player selects a mainland 12 for the robber. Run `node --import tsx scripts/cloth-variable-simulation.ts 100 62000` to reproduce the AI validation. [100-match report](benchmarks/seafarers-balance/cloth-variable-100.json).

### New World player port setup

New games in the web interface alternate players through ten randomly ordered port markers. Each marker must occupy a coastal edge and cannot share a vertex with another port. The first settlement turn resumes with the starting player. Existing saves and programmatic games retain automatic placement unless `newWorldPortSetup: 'players'` is requested. New World starts the robber and pirate off the board because its standard terrain has no desert. [Official Seafarers FAQ](https://www.catan.com/faq/seafarers) · [2025 rulebook, page 20](https://www.catan.com/sites/default/files/2025-03/CN3083%20CATAN%E2%80%93Seafarers%20Rulebook%202025%20secured%20reduced.pdf#page=20).

[20 seeded AI matches](benchmarks/seafarers-balance/new-world-player-ports-20.json) completed with zero invalid actions. The [setup browser check](../scripts/new-world-ports-browser-check.ts) exercises desktop and emulated mobile selection. Free-form terrain editing remains unavailable.
