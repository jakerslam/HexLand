# Browser regression: resource ownership and production HUD

**Environment:** Chrome, local Vite app, 1664×883 viewport. Run against `http://127.0.0.1:5174/`.

1. Start a four-player human game with seed `42851`.
2. Place the human's first village at center node `c:0,2`; place its setup road by hovering directly over the highlighted connection line and clicking it. Verify the BUILD PREVIEW names the same canonical connection ID as the resulting placed road.
3. Complete the remaining setup and place the second human village at center node `c:0,1`.
4. Confirm the second-village setup grant appears once and the HUD reads 1 wool.
5. End the human's first normal turn. During Rowan, Ash and Oak's turns, verify the banner changes to the active player while the top resources and victory points remain bound to You. For the selected placements, the inventory remains 1 wool until production.
6. At the round boundary, confirm the HUD reads 2 ore and 3 wool. Expand Your economy and confirm the transaction ledger attributes +2 ore to `c:0,2` and +2 wool to `c:0,1`; the second normal turn begins at those same totals.
7. In the construction preview, hover a legal road connection with insufficient resources. Confirm the exact connection ID, cost of 1 wood and 1 brick, and missing-resource feedback appear before clicking.
8. In Watch AI Game, pause after inventories differ, select another player's row, and verify the resource HUD and economy panel follow the selected player while the turn banner follows the active player.

**Verified:** All eight checks passed in the live browser. The road hover originally missed the visible dashed road and clicks fell through to tile selection. Replacing the separate raycast strip with screen-space distance checks against the projected rendered connection fixed both hover preview and click placement. The clicked road's ID was `interior:c:0,2|v:-1,5`, matching the preview. Spectator inspection was verified while the game was paused: selecting Ash changed the HUD from Rowan's inventory to Ash's, with the turn banner remaining on Rowan.
