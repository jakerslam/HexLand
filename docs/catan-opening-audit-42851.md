# Classic Catan opening audit · seed 42851

Reproduce with `pnpm --filter @hexlands/simulator exec tsx src/opening-audit.ts`. The human seat's legal choices are selected by the same heuristic command chooser for a deterministic, repeatable audit; the other three seats are AI.

## Human inventory checkpoints

| Checkpoint | Wood | Brick | Ore | Wheat | Wool |
| --- | ---: | ---: | ---: | ---: | ---: |
| Before setup | 0 | 0 | 0 | 0 | 0 |
| After first settlement | 0 | 0 | 0 | 0 | 0 |
| After second settlement | 0 | 0 | 0 | 0 | 0 |
| After setup grant | 1 | 0 | 1 | 0 | 0 |
| Start of first normal turn | 1 | 0 | 1 | 0 | 0 |
| End of first normal turn | 1 | 0 | 1 | 0 | 0 |
| After Rowan's turn | 1 | 0 | 1 | 0 | 0 |
| After Ash's turn | 1 | 0 | 1 | 0 | 0 |
| After Oak's turn / start of round 2 | 1 | 0 | 1 | 0 | 0 |

The only human inventory change was the documented second-settlement grant: one wood and one ore. The player's setup, normal-turn and opposing-turn boundaries did not reset or spend resources.

## Production trace

All normal-turn production happened immediately after dice rolls, not at an end-of-round boundary:

| Player | Dice | Total | Human gained from this roll |
| --- | --- | ---: | ---: |
| You | 4 + 5 | 9 | 0 |
| Rowan | 4 + 5 | 9 | 0 |
| Ash | 4 + 6 | 10 | 0 |
| Oak | 1 + 5 | 6 | 0 |

On this seed, neither human setup site touches a number-9 or number-10 producing hex, and the human roll was 9. The human therefore has only the two starting resource cards at the beginning of their second normal turn. This is a seed-specific early-game economy result, not evidence of a shared inventory or missing round-boundary payout. Adjusting the starting grant or production balance would be a separate gameplay change.

## Result

The opening audit confirms that the human inventory is independent and persistent through the first full table rotation, setup resources are granted once, and production is credited to the owners whose settlements touch the rolled hexes. The seed can produce a resource-poor opening for the human. The one-game headless AI run on the same seed completed in 23 rounds with no invalid AI actions; this checks that a match can finish, not overall balance or seat fairness.
