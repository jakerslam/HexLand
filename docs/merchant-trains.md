# Merchant Trains development scenario

The development menu includes Merchant Trains under Traders & Barbarians. The private alpha remains gated while expansion validation continues.

The rules are based on the [2025 CATAN Traders & Barbarians rulebook](https://www.catan.com/sites/default/files/2025-04/CN3089%20CATAN%20%E2%80%93%20T%26B%20Rulebook.pdf), CN3089 v6.250701, pages 13–14.

The central watering hole starts three outward trains. Wagons extend from train heads without branching, and can join at intersections. A building between two wagons gains one point. An owned road sharing a wagon edge contributes an extra length to the longest-route calculation. The scenario requires 12 points. A player who builds a settlement or upgrades a city during an action phase triggers one end-of-turn vote, with wheat and wool bids returned to the bank after placement. Tied locations fall back to the largest individual bid, then the active player.

The interface collects bids first, then allows whole-bid location assignment after players can inspect the totals. A majority bidder chooses directly. Earlier assignments are visible to subsequent voters. Physical board geometry and visual orientation still need independent review. The separate [Caravans scenario](the-caravans.md) uses the original camel model. Combining this scenario with other expansions is outside scope.

Tests cover outward starts, non-branching paths, ties, invalid bids, resource transfers and replay. The [100-match simulation](benchmarks/merchant-trains-2026-12.json) completed without invalid actions. This is simulation evidence and does not establish full rules parity.
