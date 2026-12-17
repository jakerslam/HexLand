# Seafarers

Seafarers is one game mode alongside Classic. New games use a seeded HexLand archipelago with a home island, a pirate island and an unexplored island. Older Island Crossing saves retain their geography.

Ships cost one wood and one wool and occupy sea or coast perimeter edges. A ship starts at an owned building or extends an owned shipping route. Roads and ships meet at an owned building. Settlements may connect to owned routes and must obey spacing. A player can move one open ship per turn, excluding ships built that turn. The pirate blocks adjacent shipping edges; on a seven or knight, a player may move it instead of the robber and steal from an eligible adjacent ship owner.

Fog conceals production information until a route discovers a tile. Land discoveries grant one matching resource, or a choice for gold; sea grants nothing. Routes cannot be placed on edges adjacent to concealed terrain. Gold production allows an available resource choice. Bank supply still applies.

The build menu includes original HexLand wonders with requirements, costs and upgrades. The pirate lair is currently a landmark. Warship conversion and fortress conquest remain unimplemented. Optional neutral villages and cloth trading can be enabled through game creation modules; they have no public scenario selector yet.

See [the parity matrix](seafarers-parity.md) for scenario coverage, validation, balance findings and limitations. The [CATAN Seafarers rulebook](https://www.catan.com/sites/default/files/2025-03/CN3083%20CATAN%E2%80%93Seafarers%20Rulebook%202025%20secured%20reduced.pdf) and [official FAQ](https://www.catan.com/faq/seafarers) informed the design.

## Validation

Run `node --import tsx --test apps/simulator/test/seafarerScenarios.test.ts apps/simulator/test/seafarers.test.ts apps/simulator/test/maritimeGeography.test.ts apps/simulator/test/clothTrade.test.ts`.
