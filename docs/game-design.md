# HexLand game design

HexLand's default game is a digital, local-play version of Classic Catan. The first playable baseline keeps standard Catan resource, construction, turn, robber, port, development-card and victory rules so future HexLand changes have a clear reference point.

## Play loop

Three or four players place settlements and connected roads in snake order. The second settlement grants its adjacent resources. Each normal turn starts with two six-sided dice. Matching number tokens produce resources for settlements and cities unless the robber blocks that hex. A seven triggers discards and robber movement; other rolls produce from the finite bank. After rolling, the player may build, upgrade, buy or play development cards, or trade with the bank using any port rates they have earned. First to ten points wins on their turn.

Human and AI actions go through the same validated engine commands. The AI uses the bank and ports; players do not exchange offers with one another in the default ruleset.

## Rules and custom fork

Costs, terrain counts, token bag, bank supply, port rates, piece counts, card deck, scoring values, and selected mechanic switches are versioned in `packages/content/rulesets/catan-classic-v1.json`. The pre-Catan HexLand values remain documented in `packages/content/rulesets/foundational-v0.2.json` for the later fork: hex-center construction, interior roads, lakes, water, and modified generation. Those archived values are not selectable in the current UI.

## Visual direction

Keep the map central and readable, with terrain-specific miniature art, player-colored roads and settlements, clear dice-number markers, a desert robber, and concise cost and production information. The board art can continue to evolve without changing the canonical world graph or Catan rules.
