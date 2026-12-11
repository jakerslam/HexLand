# HexLand physics and foundational ruleset

This document separates geography and simulation invariants from configurable game rules. It is the current v0.2 rules reference. Standard Settlers of Catan mechanics are the comparison baseline; the deviations listed below are intentional project decisions for HexLand.

## Simulation laws

### Spatial identity and topology

- The board uses flat-top axial hexes `(q, r)` with centers `x = 1.5q`, `y = √3(r + q/2)`.
- A tile center has the canonical ID `c:q,r`. A vertex uses its integer-lattice coordinate `v:x,y`. A geographic connection ID contains its kind and lexically ordered canonical endpoint IDs.
- Each hex contributes six center-to-vertex interior connections and six vertex-to-vertex perimeter connections. Shared vertices and perimeter edges are represented once and list all adjacent tiles.
- Node and connection records define authoritative geography. Rendering, picking, AI commands, roads and settlements refer back to those IDs. Screen coordinates are presentation and never become game identity.
- A road occupies one geographic connection. A settlement or city occupies one spatial node. Neither changes the topology.

### Adjacency, spacing and connectivity

- Geographic adjacency is defined only by connection endpoints. Euclidean distance is not used for settlement spacing.
- `minimumSettlementGraphDistance: 2` means settlements may not occupy directly connected nodes. The check is independent of ownership, roads and setup phase.
- A normal settlement requires an incident road owned by the constructing player. An opposing road never grants access.
- A road must occupy an existing, buildable, unoccupied connection and join the owner’s settlement or road network. It may not pass through an opposing settlement. Both center-to-corner interior connections and corner-to-corner perimeter connections are enabled.
- Construction legality is determined by the same engine commands for human and AI controllers.
- Hover previews use the same physical placement rules as construction, including ownership, connectivity, occupancy, spacing and the configured road geography. Resource affordability is displayed separately, so a valid road or settlement ghost remains visible even when the player cannot yet pay its cost; rejected construction still consumes nothing.

### Occupancy and accounting

- Structure and road ownership is stored separately from world nodes and connections.
- A command is validated before state is copied or changed. A rejected command changes no resources, structures, roads, score or turn state.
- Valid resource IDs come from the rules content package. Costs, production thresholds, spacing, construction permissions and victory limits come from the selected JSON ruleset.
- Future systems must preserve attributable resource transfers, deterministic replay and explicit simulation ordering; they are not implied to exist in v0.1.

### Time and determinism

- A seeded world generator creates terrain and productivity. Equal seeds, map settings, ruleset versions and command sequences must yield equal results.
- Setup follows a forward then reverse player order. Each player places two free settlements and one adjacent free road for each. There is no production during setup. The second settlement grants its adjacent terrain resources before round one.
- In normal play, turns advance sequentially. Production credits accumulate at the end of a full round and are converted using the configured threshold.
- Simulation and rendering do not use wall-clock time to determine authoritative outcomes. Spectator speed only schedules when the next AI action is displayed.

## Base-game comparison and implementation status

| Standard Catan mechanic | HexLand v0.1 status | Intentional difference or remaining work |
| --- | --- | --- |
| 19-hex board, 54 intersections, 72 roads | Implemented for radius 2; topology tests also cover radii 1–4 | Configurable radii 2, 3 and 4 are available in the UI. |
| Settlements on vertices, cities upgrade settlements | Implemented | Hex-center construction is also enabled. |
| Roads on perimeter edges only | Partially implemented | Standard corner-to-corner roads are enabled. HexLand also enables center-to-vertex interior roads, following the user's explicit request to add these connections. |
| Settlement distance rule | Implemented as graph distance at least 2 | Applies to friendly and opposing structures during setup and normal play. No Euclidean rule. |
| Setup: snake order, two settlements and adjacent roads | Implemented; player chooses human placements | Free opening roads remain connected to the settlement just placed. |
| Second settlement grants adjacent starting resources | Implemented | Uses HexLand’s six-resource terrain set. |
| Road cost: wood + brick | Implemented from JSON | Same as base game. |
| Settlement cost: wood, brick, grain, wool | Implemented with water added | Water is an established HexLand resource and cost. |
| City cost: 3 ore + 2 grain | Implemented with water added | City costs one water in the current ruleset. |
| Dice determine per-hex production; cities produce double | Partial substitute implemented | Productivity credits accumulate once per round; the threshold and center multiplier are configurable. No dice are rolled. |
| Robber on a 7, discard and steal | Not implemented | Current productivity values are not turn dice. No robber behavior is inferred. |
| Bank trade, ports and player-to-player trades | Bank trade at 4:1 and player offers/counters implemented | Ports are not implemented. Player offers support targeted or broadcast proposals; offers expire at the end of the proposing turn. |
| Development cards, largest army, longest road | Not implemented | No substitute scoring has been added. |
| 10 victory points | Implemented from JSON | Round 200 ends in a draw if no player wins. The simulator rotates the starting seat evenly across its batch; normal games default to seat one. |
| Five base resources | Implemented plus water | Water and lake tiles are intentional HexLand content. |
| Fixed standard terrain and number-token distribution | Replaced by seeded configurable generation | Current resource mix and weighted productivity are HexLand deviations. |

## Authoritative v0.1 deviations

The following settings are intentional and should not be silently normalized to base Catan:

- Settlements can occupy tile centers as well as vertices.
- Roads can occupy interior center-to-vertex connections as well as perimeter edges.
- Lakes produce water; water is included in settlement and city costs.
- Terrain counts, productivity weights, map radius and seed are configurable.
- Production uses accumulating credits and a center-production multiplier instead of dice outcomes.
- Roads can be placed only on interior center-to-corner connections; perimeter connections remain part of geography but are not legal road sites.
- Player-to-player trade offers are synchronous during the active offer turn. They are not persistent contracts or a marketplace.

Terrain counts and productivity weights are loaded from the ruleset JSON and passed into the world generator. Lakes are water-producing terrain. Perimeter connections remain in world geometry but the current ruleset disables roads on them; interior roads require their tile to be land. These are ruleset choices, not changes to spatial identity, graph connectivity, occupancy or atomic command validation. If a future mechanic conflicts with a base-game rule, record the conflict and options here before changing the ruleset.

## Deferred architecture

Wrapping worlds, edge-midpoint nodes, rivers, travel, contested infrastructure, finite reserves, portals, clans and combat remain future proposals. Construction, round, production and trade changes emit ordered typed events. Accepted commands are retained in the deterministic command log, and `replayCommands` reconstructs state from an initial state plus commands. Saves carry format version 2 and ruleset version 0.2.0; incompatible saves are rejected with a prompt to start a new game rather than silently loading incompatible state. These logs are the replay foundation; user-facing explanations remain separate history strings.
