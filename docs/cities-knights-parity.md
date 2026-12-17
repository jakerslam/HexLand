# Cities & Knights parity and architecture

Rules reference: [CATAN 2025 English rulebook](https://www.catan.com/sites/default/files/2025-03/CN3087%20CATAN%E2%80%93Cities%26Knights_%20Rulebook.pdf) and [official clarifications](https://www.catan.com/faq/cities-knights). HexLand uses original identifiers and presentation. Seafarers cloth holdings remain separate from commodity cards.

The engine can be instantiated with `ruleset: 'citiesKnights'` for development. The mode is not yet advertised in the game picker. The engine milestone needs broader interaction tests and a dedicated playable interface before public release.

| Mechanic | Rule / engine implementation | Status | UI / AI / validation remaining |
| --- | --- | --- | --- |
| Setup | Settlement then city in reverse order, starting cards from city | Implemented | Setup test; verify browser labels |
| Dice | Two numbered dice and event die, event first | Implemented | Interaction tests and presentation |
| Production | City terrain mappings, robber, finite banks, shortage allocation | Implemented | More shortage tests and previews |
| Trade | Mixed goods consent, bank, generic/specific ports | Implemented | Dedicated goods UI and AI |
| Improvements | Player-level tracks, costs 1–5, city prerequisite | Implemented | Track UI and AI |
| Special abilities | Trading House, Fortress, Aqueduct | Implemented | Interaction tests |
| Progress cards | Three seeded 18-card decks, hand limits, immediate points, card effects and decisions | Implemented provisionally | Per-card and edge-case validation, private selection UI |
| Knights | Persistent identity, recruitment, activation, promotion, routes, displacement | Implemented provisionally | Detailed graph tests, UI and AI |
| Robber | Inactive before first invasion, eviction and mixed-card theft | Implemented provisionally | Interaction tests and presentation |
| Barbarians | Track, city strength, active defense, pillage and tied rewards | Implemented provisionally | Tie and protected-city tests; threat display |
| Walls | Three per player, +2 discard limit, removed on pillage | Implemented provisionally | Discard and pillage tests |
| Metropolises | Track ownership, free-city placement, level-five transfer, protection and points | Implemented provisionally | Transfer tests and UI |
| Merchant | Card placement, ownership, 2:1 resource exchange and point | Implemented provisionally | Ownership tests and UI |
| Victory | 13 points, active player | Implemented provisionally | Full-match validation |
| Save / replay | Serializable state and command replay | Basic replay test | Save validation and browser reload |
| AI | Existing Classic and Seafarers controllers | Expansion strategy outstanding | Decisions, economic and military planning |
| Presentation | Existing world renderer | Expansion presentation outstanding | Commodity icons, cards, units, walls, metropolis and fleet |
| Validation | Focused engine tests | Partial | Browser, 20/100/500 seeded matches, performance and balance |

## Boundaries

World topology remains in world. Rules data and card counts live in content. Engine state owns all decisions and seeded outcomes. Renderer and UI must consume the state without changing it. Combined Seafarers play is excluded.

## Known limitations

Progress effects have received limited automated coverage. The local engine state contains private hands and decks, so any future network interface needs a player-specific projection. Development options for private card inspection must be shown only during the relevant card interaction. Visual assets, full AI strategy, development studio, onboarding, full-match browser validation and balance experiments remain outstanding. No complete parity claim is made.
