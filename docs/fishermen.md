# Fishermen of Catan

The experimental Traders & Barbarians scenario adds a lake, coastal fishing grounds, hidden fish tokens, fish purchases and the Old Boot. It is available in development.

The reference is the [CATAN Traders & Barbarians rulebook](https://www.catan.com/sites/default/files/2025-04/CN3089%20CATAN%20%E2%80%93%20T%26B%20Rulebook.pdf), 2025 edition, pages 9–10.

The current implementation uses a seeded board and token supply, seven-token hand limit, fish expenditures, and a transferable boot. Fish values are omitted from public events. The map and fishing-ground placements are approximations of the printed board. Automatic low-token replacement is a presentation and rules adaptation that needs further verification against the official procedure. Full parity remains unverified.

The deterministic 100-match simulation is recorded in [the benchmark](benchmarks/fishermen-2026-12.json). A [UI screenshot](evidence/fishermen-tokens.png) shows the token panel.
