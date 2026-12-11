# Resource ownership, production and opening audit

## Rules and implementation

Player inventory is stored on each player in `GameState.players[].resources`; there is no shared withdrawable pool. Normal construction charges only the authorized active player. Bank trades charge the active trader. Player trades move the explicit offered bundles between the named participants. Ending a turn does not clear inventories.

Production credits are keyed by settlement ID and geographic deposit ID. Each structure earns its own productivity credits; once a deposit threshold is reached, only that structure's owner receives the resource. Center production applies `centerProductionMultiplier`; cities multiply settlement production by their level. Expected production uses the same rules and the interface labels the values as per-cycle estimates. The ruleset's second setup village grants one unit of each adjacent resource once, when setup finishes.

A round's production is resolved after the last player ends the turn and before the starting player begins the next round. The engine records one `ResourcesProduced` event per producing settlement, with the owner, node and resource quantities. Build and upgrade events record signed resource deductions; bank and player trades retain their explicit transfers. Save data includes both inventories and production credits.

## Seed 42851 opening trace

Reproduced a human versus Rowan, Ash and Oak, using the standard radius-2 map and the human as starting player. Human inventory, in wood / brick / ore / wheat / wool / water order:

| Boundary | Inventory |
| --- | --- |
| Before initial placement | 0 / 0 / 0 / 0 / 0 / 0 |
| After first human village | 0 / 0 / 0 / 0 / 0 / 0 |
| After second human village (before setup completes) | 0 / 0 / 0 / 0 / 0 / 0 |
| Setup complete, after opening grant | 0 / 0 / 1 / 0 / 0 / 0 |
| First normal turn begins | 0 / 0 / 1 / 0 / 0 / 0 |
| First normal turn ends | 0 / 0 / 1 / 0 / 0 / 0 |
| After Rowan's turn | 0 / 0 / 1 / 0 / 0 / 0 |
| After Ash's turn | 0 / 0 / 1 / 0 / 0 / 0 |
| After Oak's turn and round production | 1 / 0 / 2 / 0 / 0 / 0 |
| Second normal turn begins | 1 / 0 / 2 / 0 / 0 / 0 |

The human's ledger has one setup grant of 1 ore, then round production of 1 wood at center `c:-2,0` and 1 ore at center `c:-2,1`. No human inventory changed during the three opponents' turns. The first normal turn boundary did not reset the inventory. Production occurred once at the wrap from Oak to the human, before the second turn.

This confirms that the reported fluctuation was the HUD following the active AI player. The opening inventory is genuinely low for this seed: the grant and first production cycle yield only three cards, fewer than the base road-plus-village costs combined. This is a deterministic early economy / balance outcome under the current rules, not a reason to grant additional resources. No balancing change was made.

## Regression coverage

`apps/simulator/test/stabilization.test.ts` covers opponent road construction and bank trading isolation, end-turn persistence, owner-specific settlement production, independent per-site credits, setup grants exactly once, save serialization of inventories and credits, center and city multipliers, and local-versus-spectator HUD selection. The same test file retains connectivity, setup, transaction, replay, and spatial-picking coverage.

Browser regression procedure for the saved seed-42851 game: start a four-player human game with seed 42851, complete setup, note the human inventory in the top HUD, end the first turn, and let Rowan, Ash and Oak finish. Confirm the HUD remains on You during all three AI turns; the round boundary should show +1 wood and +1 ore with settlement attribution, then the human begins round two at 1 wood and 2 ore. Open the economy panel and confirm per-site and per-resource estimates plus the event ledger. In spectator mode, click another player row and confirm the top resource HUD follows the selected player while the turn banner continues following the active player.

The simulator audit uses first-legal human setup choices so the trace can be reproduced without pointer input. The browser playtest also used seed 42851, with human villages at center nodes `c:0,2` and `c:0,1`; its setup grant therefore differed: 1 wool. The HUD showed 1 wool at the start and end of the first turn and throughout Rowan, Ash and Oak's turns. At the round boundary it showed 2 ore and 3 wool; the event ledger attributed +2 ore to `c:0,2` and +2 wool to `c:0,1`. These different values are expected because opening grants and production depend on the human's chosen settlement locations.
