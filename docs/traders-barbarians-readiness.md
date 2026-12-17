# Traders & Barbarians readiness

The [official expansion overview](https://www.catan.com/traders-barbarians) describes five scenarios. Consult the linked rulebook and [official FAQ](https://www.catan.com/faq/traders-barbarians) before implementing individual commands. This is a planning inventory, with no new selectable game modes.

| Scenario | Reuse | Work required |
| --- | --- | --- |
| The Fishermen of Catan | Seeded terrain, resource bank and port UI | Fishing grounds, fishing tokens and their random allocation, spend effects and UI, AI valuation |
| The Rivers of Catan | World topology, roads, settlement placement | River edges, bridges and coin accounting, trade and victory implications, terrain art |
| The Caravans | Graph paths, merchant presentation, seeded commands | Shared camel paths, placement voting and tie resolution, route and scoring effects, camel models and AI |
| Barbarian Attack | Knight presentation, path queries, deterministic events | Scenario-specific barbarian pieces, attacks, capture and scoring rules, castle placement, movement UI |
| Traders & Barbarians | Roads, cargo, wagons, packhorse and trading components | Commodity cargo inventory and delivery state, production sites, wagon movement and upgrades, blocked routes, rewards and AI |

## Reuse boundaries

World owns geometry and generation. Engine must own scenario entities, legal commands, seeded randomness and scoring. Renderer consumes read-only paths and uses existing visual cargo and transport where appropriate. AI should score legal actions using the same engine queries. Existing Cities & Knights commodities and knights have different rules from these scenarios and should not be reused as authoritative equivalents without explicit adaptation.

The next step is a rulebook-backed fixture suite for one scenario, beginning with movement and tie cases. Validate save/replay, resource conservation, scoring, AI completion and interaction on touch before exposing a mode. The existing cart and packhorse assets are presentation primitives and do not establish gameplay support.
