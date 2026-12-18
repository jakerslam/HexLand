# Barbarian Attack

The experimental Traders & Barbarians scenario implements coastal conquest, knight movement and resolution, prisoner scoring, gold exchanges, and the scenario development deck. The engine owns all outcomes and the renderer presents the resulting state.

The reference is the [2025 CATAN Traders & Barbarians rulebook](https://www.catan.com/sites/default/files/2025-04/CN3089%20CATAN%20%E2%80%93%20T%26B%20Rulebook.pdf), pages 15–19.

The board uses a seeded approximation of the printed terrain and number layout. The castle and knight markers are procedural previews. Card choices and movement use lists in the interface. The exact printed board, all edge cases and physical play parity still require verification. Three-player and four-player games are supported; Catan for Two is outside this implementation.

The [100-match benchmark](benchmarks/barbarian-attack-2026-12.json) records completion, invalid actions and conservation checks. [Board](evidence/barbarian-attack-board.png) and [gold exchange](evidence/barbarian-attack-gold.png) screenshots show browser inspection.
