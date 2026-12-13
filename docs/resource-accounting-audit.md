# Resource accounting · Classic Catan v1

Each player holds an independent inventory. `GameState.bank` is the shared finite supply of physical resource cards. Dice rolls resolve production immediately for settlements and cities adjacent to matching number tokens; the robber blocks production at its current hex. When the bank cannot fulfill all claims for one resource, no player receives that resource on that roll. Construction, discard, robber theft, development cards, opening grants and bank trades record attributable events.

There is no round-boundary production pool, no per-settlement accumulation credit, and no player-to-player trade in the current default ruleset. The earlier credit-production audit has been superseded by the Classic Catan rules.

The seed 42851 opening inventory trace is documented in [`catan-opening-audit-42851.md`](catan-opening-audit-42851.md). It found that the human starts their second normal turn with 1 wood and 1 ore because the seed's first four dice rolls did not produce for the human's chosen sites. This is a seed-specific balance outcome, not shared inventory or missed round production.

The browser HUD stays bound to the local player during a human game. Spectator mode can select which player's inventory to inspect. The same engine queries feed expected per-roll production summaries and owned-site production views.

The previous HexLand inventory and round-credit report is preserved in Git history. Ruleset-specific economy reports belong alongside the versioned ruleset so that future changes do not make old conclusions look current.
