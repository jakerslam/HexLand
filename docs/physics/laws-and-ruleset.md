# HexLand simulation laws and Classic Catan rules

HexLand's default playable ruleset is **Classic Catan v1**. The configurable values live in [`catan-classic-v1.json`](../../packages/content/rulesets/catan-classic-v1.json); the engine is the authority for legal actions, inventories, production and scoring. The previous HexLand foundation is retained in [`foundational-v0.2.json`](../../packages/content/rulesets/foundational-v0.2.json) as a record of the intended custom fork.

## Simulation laws

### Spatial identity and topology

- The world uses flat-top axial hexes `(q, r)` with centers `x = 1.5q`, `y = √3(r + q/2)`.
- A tile center has canonical ID `c:q,r`; a corner uses its integer-lattice coordinate `v:x,y`. A connection ID records its kind and lexically ordered endpoint IDs.
- The graph contains hex centers, corners, center-to-corner interior connections, and corner-to-corner perimeter connections. Shared geography has one canonical record.
- In Classic Catan, only corner nodes are settlement sites and only perimeter connections are road sites. Center nodes and interior connections remain in the world graph for the established HexLand fork, but are disabled by the Classic ruleset.
- Rendering, picking, previews and commands refer to the same world IDs. Camera and screen coordinates never define game identity.
- Settlements are at least two perimeter connections apart. This graph rule applies to every player's settlements in setup and normal play; it has no Euclidean-distance test.
- Normal roads must join the owner's settlement or road network. An opposing settlement blocks a road from extending through that node. A normal settlement must touch one of the constructing player's roads.

### State, commands and determinism

- `packages/engine` owns all authoritative state and validates commands before mutation. Rejected commands preserve inventories, pieces, score and turn state.
- `packages/world` owns seeded map generation and topology. `packages/ai` chooses commands and dispatches them through the engine. `packages/renderer` reads state and world data without mutating them.
- Seed, ruleset version and command sequence determine the simulation. Presentation animation and spectator speed do not affect game outcomes.
- Player resource inventories are independent. The bank is the finite supply of physical resource cards; it is not a shared player inventory or a geographic deposit system.

## Classic Catan v1 rules reference

| Mechanic | Classic rule | HexLand implementation status |
| --- | --- | --- |
| Players and map | 3–4 players; radius-2 board of 19 hexes | Implemented; the new-game UI offers 3 or 4 players and the Classic board. |
| Terrain and tokens | 4 forest, 4 pasture, 4 fields, 3 hills, 3 mountains, 1 desert; 18 standard number tokens; no adjacent 6/8 | Implemented as a seeded shuffle of the configured terrain and token bags, rejecting adjacent 6/8 layouts. The desert has no production token or resource. |
| Resources | Wood, brick, ore, grain/wheat and wool | Implemented. Water is not part of Classic play. |
| Opening placement | Snake order; each player places 2 settlements with an adjacent free road; second settlement grants resources from adjacent producing hexes | Implemented. First normal turn starts with the first setup player. |
| Settlement spacing | No settlement directly next to another settlement | Implemented by perimeter-graph distance, including setup and opponents. |
| Building costs | Road: 1 wood + 1 brick. Settlement: 1 each wood, brick, wheat and wool. City: 3 ore + 2 wheat. Development card: 1 ore, wheat and wool. | Implemented from the rules JSON. |
| Piece limits | 15 roads, 5 settlements, 4 cities per player | Implemented. Upgrading returns the settlement piece to its owner. |
| Turn order | Roll 2 six-sided dice before normal actions; end turn after actions | Implemented. A previously purchased Knight may be played before rolling. |
| Production | Matching number tokens pay 1 resource per settlement and 2 per city | Implemented on each dice roll. The robber-blocked hex does not produce. |
| Bank shortage | If the bank cannot supply all players' claims of one resource, nobody receives that resource for that roll | Implemented per resource type. Other resource types still resolve normally. |
| Seven and robber | Players with more than 7 cards discard half, rounded down; move robber; steal one random card from an adjacent opponent with cards | Implemented. The robber starts on the desert. |
| Bank and ports | 4:1 bank trade; generic ports 3:1; matching resource ports 2:1 | Implemented. Player-to-player offers have been removed from the base game. Port access requires a settlement or city at either endpoint of its coast connection. |
| Development cards | 14 Knights, 5 Victory Points, 2 Road Building, 2 Year of Plenty, 2 Monopoly; buy at most one action card per turn; cannot play a card the same turn it was bought | Implemented, including card effects and hidden victory points. |
| Awards | Longest Road: 5 continuous roads for +2 points. Largest Army: 3 Knights for +2 points. Ties retain the current holder when applicable. | Implemented and recomputed after road or Knight changes. |
| Scoring and finish | Settlement 1 point, city 2 total, awards 2 each; first player to 10 wins on their turn | Implemented. Hidden Victory Point cards count when checking for a win and are revealed then. |

## Intentional differences and unresolved choices

- **Seeded layout:** Terrain and standard number tokens are shuffled for each seed, with the red-token spacing rule enforced. This supplies reproducible variable boards instead of one fixed physical layout.
- **HexLand geography remains available for the fork:** [`foundational-v0.2.json`](../../packages/content/rulesets/foundational-v0.2.json) preserves center construction, interior roads, lakes and water, the earlier generation profile, and water-inclusive costs. Those values are archived but are not selectable in the current game UI; the active engine is bound to Classic Catan v1. Selecting another ruleset will need an adapter for its production and turn model.
- No resource deposits are consumed by production. Deposits remain descriptive terrain data; the bank supplies resource cards.
- Number tokens are also called production numbers in some UI text. They are dice totals, not per-round credits or productivity ratings.
- If a future mechanic conflicts with a Classic rule, document the conflict and proposed resolution here before changing default play. Do not silently introduce new gameplay rules.

## Deferred work

Online multiplayer, save migrations and cross-version replay guarantees, richer AI strategy, tournament balancing, additional map shapes, and the custom HexLand fork remain future work. The app currently rejects incompatible saved games and asks the player to start a new game rather than silently migrating them.
