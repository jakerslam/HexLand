# Explorers & Pirates development

The five scenarios are available as experimental games in development and alpha builds. The player interface includes legal-location highlighting, a manual, computer opponents, local saves, replay export, settings and a results dialog. Full browser playthroughs and visual validation remain outstanding. Do not interpret the scenario definitions as verified rules parity.

## Rules and sources

The implementation targets the 2020 English edition of the [official rulebook](https://www.catan.com/sites/default/files/2021-06/catan_e_p_2020_merged_200707.pdf) and incorporates the [official FAQ](https://www.catan.com/faq/explorer-pirates), including the Fast Gold correction, harbor swaps and immediate Swift Voyage movement. The independently written code contains no copied rulebook text or third-party game assets.

| Scenario | Target VP | Missions | Implementation status |
| --- | ---: | --- | --- |
| Land Ho! | 8 | None | Ships, settlers, harbors, discovery, basic economy and free setup implemented. Printed harbor, settlement, road and ship positions implemented from the 2020 diagram. |
| Pirate Lairs | 12 | Pirate Lairs | Crew placement, capture rewards, hero resolution, recovery and pirate tribute implemented. Full parity unverified. |
| Fish for Catan | 15 | Pirate Lairs, Fish | Fish roll, collection and delivery implemented. Council dock geometry needs verification. |
| Spices for Catan | 15 | Fish, Spices | Friendship, cargo, delivery and three advantages implemented. Full parity unverified. |
| Explorers & Pirates | 17 | All three | Composes the same mechanics. End-to-end playthroughs remain outstanding. |

The 2020 Spices scenario does not include the Pirate Lairs mission. Pirate ships are still used. The 5–6 player extension is out of scope.

## Code boundaries

- `packages/world/src/explicitWorld.ts` builds canonical graph IDs from explicit axial tiles.
- `packages/engine/src/explorationScenarios.ts` supplies seeded layouts, regional tile bags and initial setup. Frame extents and Council dock locations require further comparison against the printed board. Number-token and lair-token pools should be checked against physical components before release.
- `packages/engine/src/explorationTransport.ts` owns the immutable expedition reducer, movement budgets, cargo, production, gold, pirate restrictions and setup. Commands return a rejection without modifying the input state.
- `packages/engine/src/explorationMissions.ts` owns mission markers, special advantages and contest resolution.
- `explorationView` strips concealed terrain, token order, hidden lair values, other wallets and RNG state. Never pass the authoritative state or generated source world to UI or AI. This is a local projection, and a future multiplayer service must enforce the boundary on the server.
- Seafarers route ships remain separate. They represent network edges and cannot substitute for movable expedition ships.

Run the new tests with `node --import tsx --test packages/engine/test/exploration*.test.ts`. These tests exercise setup for two to four players, seeded layouts, discovery, cargo capacity, scoring, gold, pirate tribute and restoration of serialized state. The [two-player simulation report](benchmarks/exploration-two-player.jsonl) records 20 completed games per scenario with no resource conservation violations. These simulations do not establish full rules parity.

## Development gameplay and test table

Open **New Game → Explorers & Pirates** to play. **Studio & tools → Exploration Test Table** is available in development only. The game uses the expedition reducer with a read-only Three.js view, computer opponents, local saves and consent-based player trades. The separate test table provides scenario resets, snapshots and vessel stress controls. The original Blender harbor is oriented toward adjacent water. Vessels interpolate between authoritative positions using the existing sailboat model. Harbor and ship presentation remain prototype quality. The test-table entry is excluded from alpha navigation. Desktop browser validation covered scenario selection and setup placements with the harbor model.

![Land Ho! setup with harbor models in the development test table](images/exploration-test-table.png)

![Discovered lair, fish shoal and spice market](images/exploration-missions.png)

A [desktop browser recording](visuals/exploration/recordings/setup-and-turn.webm) shows setup and a computer turn. This is a prototype recording with software rendering. Desktop and emulated mobile landscape smoke checks cover opening the game, settings and manual. Full-match browser validation remains outstanding.

## Simulation evidence

Run `node --import tsx apps/simulator/src/exploration.ts 100 1` for seeds 1–100 with three players per scenario. The heuristic AI uses the player projection and submits commands through the authoritative reducer. The initial policy stalled on cargo pickup, so the policy now routes empty ships toward stored cargo and reserves resources for useful purchases.

The final batch completed 100 of 100 games in each scenario, with no resource conservation violations. Average turns were 25.77 for Land Ho!, 46.85 for Pirate Lairs, 55.87 for Fish for Catan, 55.53 for Spices for Catan and 65.77 for Explorers & Pirates. The full action counts and results are in [the simulation report](explorers-pirates-simulations.jsonl). Simulation success does not establish official rules parity.

Original fish shoals and spice markets are also available in `assets/blender/exploration/` and exported by `scripts/blender/build-exploration-missions.py`. Discovered pirate lairs reuse the existing Seafarers fortress.

The original harbor source is `assets/blender/exploration/harbor.blend`, exported to `apps/web/public/assets/exploration/harbor.glb` by `scripts/blender/build-exploration-harbor.py`. It uses original geometry and materials and has no third-party dependencies.

## Vessel performance

The development table includes a presentation-only stress test for 1, 5, 10, 25 and 50 animated vessels. Vessel geometry is instanced across ships. In a short Chromium SwiftShader run, the 50-vessel sample fell from 2,320 to 1,730 draw calls after instancing. The scene remained around 3 FPS in software rendering. The underlying board is still expensive, and these samples do not establish physical-device performance. See the [benchmark samples](benchmarks/exploration-vessels.json).

## Remaining work

1. Verify frame geometry, terrain and token bags, and Council docks. Land Ho! printed setup and two-player neutral starting obstacles are covered by regression tests. Two-player games automatically place the unused colors’ starting buildings and roads, leaving their ships off the board. The player setup supports one human and one to three computer opponents.
2. Complete full-match desktop and mobile browser validation. Expedition saves use the shared save store and new games support deterministic replay export. Older saves without command history cannot export a replay.
3. Improve the visibility-limited heuristic AI with multi-turn planning and additional scenario-specific strategy.
4. Refine ship and mission animation, fog and sound. The player manual and test table are available; dedicated studios remain outstanding.
5. Profile actual gameplay and validate the development deployment. Verify the protected hosted alpha before inviting testers.

## Cross-expansion compatibility

| Capability | Existing HexLand | Explorers & Pirates | Reconciliation |
| --- | --- | --- | --- |
| Production and roads | Classic, Seafarers, Cities & Knights | Standard resource production and roads | Reuse graph and costs, apply scenario restrictions. |
| Maritime routes | Seafarers | Independent movable ships | Share geometry and visuals, keep route ownership separate. |
| Cargo and units | Limited existing presentation | Physical capacity and containment | Share movement and cargo validation when Traders & Barbarians is implemented. |
| Harbors | Seafarers trade ports | Upgraded coastal settlements with basins | Distinct mechanics and scoring. |
| Cities, commodities, improvements, metropolises | Cities & Knights | Not used | Keep rules independent. |
| Knights and barbarians | Cities & Knights | Crew and pirate mission | Distinct authority and presentation. |
| Wonders | Seafarers | Not used | Independent objectives. |
| Rivers, bridges, caravans | Traders & Barbarians scenarios | Not used | Keep scenario-specific road and caravan rules separate. |
| Fishing | Traders & Barbarians fish tokens | Physical fish deliveries | Do not conflate with fish tokens. |
| Exploration | Seafarers fog | Regional shuffled tiles and discovery rewards | Reuse visual concepts with separate rules. |
| Neutral settlements | Seafarers villages | Spice villages and friendship | Share presentation only until rules are reconciled. |
| Missions | Scenario-specific Seafarers goals | Three progress tracks | Reuse progress concepts with explicit scenario scoring. |
| Gold | Seafarers fields | Gold coins, compensation and exchanges | Different economy and spending limits. |
| Victory | Mode-specific | 8/12/15/15/17 VP | Keep scenario configuration authoritative. |

### Sailing and pirate regression

The [December 18 regression](benchmarks/exploration-pirate-regression-2026-12-18.jsonl)
ran 100 three-player games per scenario on revision
[2396d56](https://github.com/jakerslam/HexLand/commit/2396d56).
All 500 games completed with zero accounting violations. Mean turns were
26.61, 53.61, 64.78, 66.86 and 77.87 in scenario order.

Moving ships may pass through an edge occupied by two ships, provided
they end on an edge with room. The command validates the whole path and
movement budget atomically. Discovering territory ends movement, so a
path cannot pass through a discovery. The [2025 mission guide, page 6](https://www.catan.com/sites/default/files/2025-04/CN3085%20CATAN%20%E2%80%93%20E%26P%20Missions.pdf)
describes this distinction. Human and AI destination selection use the
same public-topology path helper.

The [crowded-edge revision](https://github.com/jakerslam/HexLand/commit/a13dab2)
also completed 20 games per scenario with zero accounting violations.
Desktop and landscape-emulated mobile browser checks passed setup, first
production, saving and reload. The browser check does not cover physical
touch devices or a complete human match.
