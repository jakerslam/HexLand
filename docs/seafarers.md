# Island Crossing

Seafarers is a separately selectable HexLand ruleset. Island Crossing is an original two-island scenario, with a 14-point target and a two-point bonus for each player's first settlement on the second island. Its geography is generated from the game seed. Two connected landmasses grow on opposite sides of a water channel, with 12 home-island hexes and 7 overseas hexes. Terrain is shuffled onto land afterward, and production tokens are assigned by the world generator. The home island is recorded in the save for setup and scoring. Lake terrain represents nonproducing sea in this scenario. Classic retains its own generation and rules.

Ships cost one wood and one wool and occupy sea or coast perimeter edges. A ship starts at an owned building or extends an owned shipping route. Roads and ships meet only at an owned building. A settlement may be built at the end of an owned ship or road, subject to normal distance rules. A player can move one open ship per turn, excluding ships built that turn. A route between owned buildings is closed. The pirate blocks adjacent shipping edges. On a seven or knight, a player may move the pirate instead of the robber and steal from an eligible adjacent ship owner. Longest route counts connected roads and ships without repeating edges.

The [CATAN Seafarers rulebook](https://www.catan.com/sites/default/files/2025-03/CN3083%20CATAN%E2%80%93Seafarers%20Rulebook%202025%20secured%20reduced.pdf) informed the route and pirate mechanics. See also the [official Seafarers FAQ](https://www.catan.com/faq/seafarers). This is an original scenario, not a reproduction of an official map. Older saves retain their original geography. Gold fields, scenario-specific awards beyond the island bonus, and additional published scenarios are not implemented.

## Validation

Run `node --import tsx --test apps/simulator/test/seafarers.test.ts apps/simulator/test/maritimeGeography.test.ts`. Classic and Seafarers share dispatch validation, while expansion state is absent in Classic. A seeded headless strong-AI game at seed 42851 reached 14 points in round 41. This is a smoke test, not a balance study.
