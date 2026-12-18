# Standard mode compatibility

This inventory describes current implementation boundaries. It does not authorize a combined ruleset. Shared visual assets do not imply interchangeable commands or scoring.

| Capability | Classic | Seafarers | Cities & Knights | Traders & Barbarians | Explorers & Pirates | Integration considerations |
| --- | --- | --- | --- | --- | --- | --- |
| Terrain production | Five resources | Resources and gold choice | City commodities | Scenario production | Regional production | Share seeded rolls and accounting, configure outputs per ruleset. |
| Roads | Network edges | Network edges | Knights can interrupt | Bridges, caravans or wagon costs | Land connections | Share topology and ownership queries. Preserve scenario legality. |
| Maritime routes | None | Ships occupy edges | None | None | Ships occupy routes as movable entities | A Seafarers edge is not an expedition ship. |
| Ship movement | None | Open route endpoints | None | None | Budget, cargo and discovery | Share presentation and geometry only where compatible. |
| Wagons | None | None | None | Trade scenario with road costs | None | Reuse vehicle visuals, keep road and sea movement separate. |
| Cargo | Resource cards | Resource cards, cloth | Goods and commodities | Physical wagon cargo | Ship manifests and units | Separate hand inventory from physical containment. |
| Harbors | Ports | Ports | Ports | Ports, scenario sites | Harbor settlements | Shared coastal orientation, distinct construction rules. |
| Cities | Production upgrade | Production upgrade | Improvements, walls, metropolises | Scenario-dependent | Harbor settlement | Never infer equivalent scoring from the model. |
| Commodities | None | Cloth tokens | Paper, cloth, coin | Wagon cargo | Fish and spice cargo | Avoid converting tokens to goods without an explicit rule. |
| Development | Development cards | Development cards | Three player tracks and progress cards | Scenario cards | Mission tracks | Keep deck timing and track benefits independent. |
| Wonders | None | Dedicated scenario | None | None | None | Unique claims and victory conditions require a separate policy. |
| Knights | Development cards | Route variant in Pirate Islands | Persistent board units | Barbarian Attack units and trade cards | Crew units | Different activation, ownership and removal rules. |
| Barbarians | None | None | Invasion track and defense | Occupation and capture | None | Do not share strength or defeat calculations. |
| Pirates | None | Pirate and fleet variants | None | None | Pirate ship and lair missions | Share art, retain independent placement and tribute rules. |
| Rivers and bridges | None | None | None | Rivers scenario | None | Bridge crossings require scenario-specific placement. |
| Caravans | None | None | None | Merchant Trains scenario | None | Shared route drawing is possible, voting is scenario-specific. |
| Fishing | None | None | None | Fish tokens and Old Boot | Shoals, cargo and delivery | Tokens and transport capacity are different systems. |
| Exploration | None | Fog and scenario discovery | None | Seeded scenario geography | Hidden regional tile bags | Separate local presentation concealment from server secrecy. |
| Neutral settlements | None | Cloth villages | None | Scenario landmarks | Spice settlements | Shared geometry can support different interactions. |
| Missions | None | Scenario objectives | Barbarian defense | Scenario objectives | Contribution and delivery tracks | Rewards must be resolved by each authoritative ruleset. |
| Gold | None | Gold terrain chooses resources | Merchant exchange benefit | Gold coins and wealth | Gold payments and exchange | Distinct currencies and limits need reconciliation before combination. |
| Victory | Ten points on own turn | Scenario targets and exceptions | Thirteen points, track rewards | Scenario-specific scoring | Scenario-specific mission points | Evaluate at the authoritative turn boundary. |

## Reusable boundaries

- World owns graph geometry and seeded terrain. Engine owns validation, state and rewards.
- AI submits the same commands as a player. Expedition AI consumes a player projection.
- Renderer consumes read-only state. Models, animation and audio remain presentation-only.
- Saves and command replays are mode-specific. A future combined game needs explicit serialization and migration rules.

## Risks for future design

Physical cargo and hand cards can double-count resources if their accounting is merged. Shared knight names conceal different timing and combat rules. Multiple scoring tracks can make short games or runaway leaders. Fog on a local client does not protect multiplayer secrets. Resolve these questions in a separate design milestone.

See [rule coverage](standard-rule-coverage.md) for verification status and [technical reuse](technical-reuse-review.md) for rendering dependencies.
