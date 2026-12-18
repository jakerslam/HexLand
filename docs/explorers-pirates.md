# Explorers & Pirates development

This is an internal engine foundation. The scenarios are **not available in the player menu**. The reducer and seeded layouts are covered by unit tests, but a full player-facing game-mode UI, AI, comprehensive browser validation and finished art remain outstanding. Do not interpret the scenario definitions as verified rules parity.

## Rules and sources

The implementation targets the 2020 English edition of the [official rulebook](https://www.catan.com/sites/default/files/2021-06/catan_e_p_2020_merged_200707.pdf) and incorporates the [official FAQ](https://www.catan.com/faq/explorer-pirates), including the Fast Gold correction, harbor swaps and immediate Swift Voyage movement. The independently written code contains no copied rulebook text or third-party game assets.

| Scenario | Target VP | Missions | Implementation status |
| --- | ---: | --- | --- |
| Land Ho! | 8 | None | Ships, settlers, harbors, discovery, basic economy and free setup implemented. Printed fixed starting positions remain unverified. |
| Pirate Lairs | 12 | Pirate Lairs | Crew placement, capture rewards, hero resolution, recovery and pirate tribute implemented. Full parity unverified. |
| Fish for Catan | 15 | Pirate Lairs, Fish | Fish roll, collection and delivery implemented. Council dock geometry needs verification. |
| Spices for Catan | 15 | Fish, Spices | Friendship, cargo, delivery and three advantages implemented. Full parity unverified. |
| Explorers & Pirates | 17 | All three | Composes the same mechanics. End-to-end playthroughs remain outstanding. |

The 2020 Spices scenario does not include the Pirate Lairs mission. Pirate ships are still used. The 5–6 player extension is out of scope.

## Code boundaries

- `packages/world/src/explicitWorld.ts` builds canonical graph IDs from explicit axial tiles.
- `packages/engine/src/explorationScenarios.ts` supplies seeded layouts, regional tile bags and initial setup. Frame extents, fixed setup and Council dock locations require comparison against a physical board. Number-token and lair-token pools should be checked against physical components before release.
- `packages/engine/src/explorationTransport.ts` owns the immutable expedition reducer, movement budgets, cargo, production, gold, pirate restrictions and setup. Commands return a rejection without modifying the input state.
- `packages/engine/src/explorationMissions.ts` owns mission markers, special advantages and contest resolution.
- `explorationView` strips concealed terrain, token order, hidden lair values, other wallets and RNG state. Never pass the authoritative state or generated source world to UI or AI. This is a local projection, and a future multiplayer service must enforce the boundary on the server.
- Seafarers route ships remain separate. They represent network edges and cannot substitute for movable expedition ships.

Run the new tests with `node --import tsx --test packages/engine/test/exploration*.test.ts`. These tests exercise setup for three and four players, seeded layouts, discovery, cargo capacity, scoring, gold, pirate tribute and restoration of serialized state. They do not establish a complete playable mode.

## Development test table

Open **New Game → Explorers & Pirates · Development prototype**, or **Studio & tools → Exploration Test Table**, in the development build. The hot-seat controls exercise the reducer against a read-only Three.js preview. The table supports computer opponents, local snapshots and consent-based player trades. The original Blender harbor is oriented toward adjacent water. Vessels interpolate between authoritative positions using the existing sailboat model. Harbor and ship presentation remain prototype quality. This entry is excluded from the alpha build. Desktop browser validation covered scenario selection and setup placements with the harbor model.

![Land Ho! setup with harbor models in the development test table](images/exploration-test-table.png)

![Discovered lair, fish shoal and spice market](images/exploration-missions.png)

A [desktop browser recording](visuals/exploration/recordings/setup-and-turn.webm) shows setup and a computer turn. This is a prototype recording with software rendering. Mobile and full-match browser validation remain outstanding.

## Simulation evidence

Run `node --import tsx apps/simulator/src/exploration.ts 100 1` for seeds 1–100 with three players per scenario. The heuristic AI uses the player projection and submits commands through the authoritative reducer. The initial policy stalled on cargo pickup, so the policy now routes empty ships toward stored cargo and reserves resources for useful purchases.

The final batch completed 100 of 100 games in each scenario, with no resource conservation violations. Average turns were 25.77 for Land Ho!, 46.85 for Pirate Lairs, 55.87 for Fish for Catan, 55.53 for Spices for Catan and 65.77 for Explorers & Pirates. The full action counts and results are in [the simulation report](explorers-pirates-simulations.jsonl). Simulation success does not establish official rules parity.

Original fish shoals and spice markets are also available in `assets/blender/exploration/` and exported by `scripts/blender/build-exploration-missions.py`. Discovered pirate lairs reuse the existing Seafarers fortress.

The original harbor source is `assets/blender/exploration/harbor.blend`, exported to `apps/web/public/assets/exploration/harbor.glb` by `scripts/blender/build-exploration-harbor.py`. It uses original geometry and materials and has no third-party dependencies.

## Vessel performance

The development table includes a presentation-only stress test for 1, 5, 10, 25 and 50 animated vessels. Vessel geometry is instanced across ships. In a short Chromium SwiftShader run, the 50-vessel sample fell from 2,320 to 1,730 draw calls after instancing. The scene remained around 3 FPS in software rendering. The underlying board is still expensive, and these samples do not establish physical-device performance. See the [benchmark samples](benchmarks/exploration-vessels.json).

## Remaining work

1. Verify frame geometry, terrain and token bags, Council docks and printed Land Ho! setup. Implement the two-player neutral pieces if supporting two players.
2. Integrate the reducer with the main game lifecycle, standard save/replay format and production contextual UI. Add full game regression fixtures.
3. Improve the visibility-limited heuristic AI with multi-turn planning and additional scenario-specific strategy.
4. Refine ship and mission animation, fog and sound. Add the player manual and dedicated studio controls. Validate in desktop and mobile browsers.
5. Profile actual gameplay and validate the development deployment. Keep the private alpha mode hidden until genuinely playable.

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
| Rivers, bridges, caravans | Traders & Barbarians absent in this checkout | Not used | Coordinate future transport interfaces when that mode lands. |
| Fishing | No Traders & Barbarians mode in this checkout | Physical fish deliveries | Do not conflate with fish tokens. |
| Exploration | Seafarers fog | Regional shuffled tiles and discovery rewards | Reuse visual concepts with separate rules. |
| Neutral settlements | Seafarers villages | Spice villages and friendship | Share presentation only until rules are reconciled. |
| Missions | Scenario-specific Seafarers goals | Three progress tracks | Reuse progress concepts with explicit scenario scoring. |
| Gold | Seafarers fields | Gold coins, compensation and exchanges | Different economy and spending limits. |
| Victory | Mode-specific | 8/12/15/15/17 VP | Keep scenario configuration authoritative. |
