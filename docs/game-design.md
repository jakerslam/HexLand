# Current game design

Hexlands is an original, local tabletop strategy game inspired by resource-producing hex boards. Its current prototype uses six resources: wood, brick, ore, wheat, wool and water. The standard map has 19 hexes; radius 3 and 4 maps are selectable.

## Play loop

Each player begins with two free villages and connected roads, plus a small starting inventory. At the beginning of a round, adjacent deposits generate resource credits. Players spend wood and brick on roads, mixed resources on villages, and ore/wheat/water on city upgrades. Bank trade exchanges four units for one. Villages are worth one point, cities two; ten points wins. A 200-round limit ends in a draw.

The active player can build multiple structures, upgrade, bank trade, then end a turn. AI turns use the same legal command path. Current AI is intentionally simple and prioritizes available settlement/upgrade actions, then roads.

## Visual direction

Warm tabletop colors, terrain-specific tile colors, small low-poly landscape features, a compact dark HUD, colored player roads and responsive action controls. The map remains the primary interface on desktop and mobile.

## Balance questions

The center production multiplier, productivity distribution, starting inventory and initial placement algorithm are provisional. Collect reproducible simulation results before tuning them.
