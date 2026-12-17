# Cities & Knights parity and architecture

Rules reference: [CATAN 2025 English rulebook](https://www.catan.com/sites/default/files/2025-03/CN3087%20CATAN%E2%80%93Cities%26Knights_%20Rulebook.pdf) and [official clarifications](https://www.catan.com/faq/cities-knights). HexLand uses original identifiers and presentation. Seafarers cloth holdings remain separate from commodity cards.

The engine can be instantiated with `ruleset: 'citiesKnights'` for development. The game picker exposes the independent mode. The dedicated panel, original commodity and event icons, mounted board pieces, manual and Art Studio scenarios are connected. Broader interaction and presentation validation remains in progress.

| Mechanic | Rule / engine implementation | Status | UI / AI / validation remaining |
| --- | --- | --- | --- |
| Setup | Settlement then city in reverse order, starting cards from city | Implemented | Setup test; verify browser labels |
| Dice | Two numbered dice and event die, event first | Implemented | Interaction tests and presentation |
| Production | City terrain mappings, robber, finite banks, shortage allocation | Implemented | More shortage tests and previews |
| Trade | Mixed goods consent, bank, generic/specific ports | Implemented | Dedicated goods UI and AI |
| Improvements | Player-level tracks, costs 1–5, city prerequisite | Implemented | Track UI and AI |
| Special abilities | Trading House, Fortress, Aqueduct | Implemented | Interaction tests |
| Progress cards | Three seeded 18-card decks, hand limits, immediate points, card effects and decisions | Implemented provisionally | Per-card and edge-case validation, private selection UI |
| Knights | Persistent identity, recruitment, activation, promotion, routes, displacement | Implemented provisionally | Detailed graph tests and animation polish |
| Robber | Inactive before first invasion, eviction and mixed-card theft | Implemented provisionally | Interaction tests and presentation |
| Barbarians | Track, city strength, active defense, pillage and tied rewards | Implemented provisionally | Tie and protected-city tests; threat display |
| Walls | Three per player, +2 discard limit, removed on pillage | Implemented provisionally | Discard and pillage tests |
| Metropolises | Track ownership, free-city placement, level-five transfer, protection and points | Implemented provisionally | Transfer tests and UI |
| Merchant | Card placement, ownership, 2:1 resource exchange and point | Implemented provisionally | Ownership tests and UI |
| Victory | 13 points, active player | Implemented provisionally | Full-match validation |
| Save / replay | Serializable state and command replay | Basic replay test | Save validation and browser reload |
| AI | Dedicated heuristic controller | Implemented provisionally | Strategic diagnostics and balance refinement |
| Presentation | World renderer, original icons, mounted models and markers | Partial | Bespoke card art, architectural models and invasion presentation |
| Validation | Focused engine tests, mode picker and mobile panel checks | Partial | Full browser match, performance and balance |

## Boundaries

World topology remains in world. Rules data and card counts live in content. Engine state owns all decisions and seeded outcomes. Renderer and UI must consume the state without changing it. Combined Seafarers play is excluded.

## Known limitations

Each playable progress effect has a command-level smoke test. Detailed interactions and rare edge cases still need additional tests. The local engine state contains private hands and decks, so any future network interface needs a player-specific projection. Development options for private card inspection must be shown only during the relevant card interaction. The Art Studio has deterministic scenarios. Mounted pieces use shared cavalry assets and simple wall, metropolis and merchant markers. Individual card illustrations, contextual onboarding, architectural models and balance refinement remain outstanding. No complete parity claim is made.


## Development and validation

Open Art Studio and select Cities & Knights Studio to inspect deterministic scenarios using the production renderer and command dispatcher. Run the following from the repository root.

```sh
node --import tsx --test packages/engine/test/citiesKnights.test.ts
node --import tsx scripts/cities-knights-simulation.ts 100 50100
node --import tsx scripts/cities-knights-simulation.ts 500 51000
```

The 20- and 100-match smoke batches completed all games. The 100-match batch preceded the correction to include the additional barbarian strength of each metropolis. The final batch uses the corrected rules. Browser scripts require the web server on port 4173 and Playwright Chromium. Set `CHROMIUM_PATH` if using an existing browser installation.

The corrected 500-match batch completed 500/500 without stalls (seeds 51000–51499). Results and event counts are in [simulation-500.json](assets/cities-knights-validation/simulation-500.json). These are heuristic self-play results and do not establish competitive balance.
