# Seafarers

Seafarers is one game mode alongside Classic. New games use a seeded HexLand archipelago with a home island, a pirate island and an unexplored island. Older Island Crossing saves retain their original geography. The home island is recorded for setup and island scoring.

Ships cost one wood and one wool and occupy sea or coast perimeter edges. A ship starts at an owned building or extends an owned shipping route. Roads and ships meet at an owned building. Settlements may connect to owned routes and must obey spacing. A player can move one open ship per turn, excluding ships built that turn. The pirate blocks adjacent shipping edges; on a seven or knight, a player may move it instead of the robber and steal from an eligible adjacent ship owner.

Fog is an animated presentation layer over ordinary terrain. The simulation conceals production information until a route discovers a tile. Land discoveries grant the discovering player one matching resource, or a choice for gold; sea grants nothing. Gold production allows an available resource choice. Bank supply still applies.

The build menu includes HexLand wonders with requirements, costs and upgrades. These are original adaptations. The pirate lair is currently a landmark; the official warship combat and fortress conquest scenario is not implemented. Additional official scenarios are not separate game modes.

The [CATAN Seafarers rulebook](https://www.catan.com/sites/default/files/2025-03/CN3083%20CATAN%E2%80%93Seafarers%20Rulebook%202025%20secured%20reduced.pdf) and [official FAQ](https://www.catan.com/faq/seafarers) informed the design. HexLand's archipelago and wonders are original adaptations.

## Validation

Run `node --import tsx --test apps/simulator/test/seafarerScenarios.test.ts apps/simulator/test/seafarers.test.ts apps/simulator/test/maritimeGeography.test.ts`.
