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

Open **Studio & tools → Exploration test table** in the development build. The hot-seat controls exercise the reducer against a read-only Three.js preview. Temporary city and route markers stand in for harbors and movable ships. This entry is excluded from the alpha build. Desktop browser validation covered scenario selection and a setup placement.

![Combined scenario setup in the development test table](images/exploration-test-table.png)

## Remaining work

1. Verify frame geometry, terrain and token bags, Council docks and printed Land Ho! setup. Implement the two-player neutral pieces if supporting two players.
2. Integrate the reducer with the main game lifecycle, save/replay format, player trades, contextual UI and legal-action enumeration. Add full game regression fixtures.
3. Implement visibility-limited AI with multi-turn planning. Run the requested simulation batches and investigate stalls.
4. Integrate persistent ship animation, harbor and mission assets, fog, sound, manual and studio controls. Validate in desktop and mobile browsers.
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
