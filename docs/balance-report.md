# Archived foundational AI simulation baseline

> Historical report for the pre-Catan HexLand economy. It does not describe the current Classic Catan v1 ruleset; its round-credit production, water resource, draw limit, and 1,000-game results are retained only for the later custom fork.

This report records a reproducible same-strategy stress run for the foundational ruleset. It is an engine and economy baseline, not a claim of balance between strategies or human players.

## Run configuration

- Games: 1,000
- Seeds: 50,000–50,999
- Map: radius 2
- Players: four balanced AI players in every game
- Starting seat: rotated evenly (250 games per seat)
- Maximum game length: 200 rounds, per the ruleset

## Results

| Measure | Result |
| --- | ---: |
| Games completed without simulator stall | 1,000 / 1,000 |
| Maximum-round draws | 87 (8.7%) |
| Rounds, minimum / median / mean / maximum | 12 / 21 / 36.9 / 200 |
| Average final points by player seat | 5.87 / 5.90 / 5.75 / 5.64 |
| Wins by player seat | 238 / 248 / 211 / 216 |
| Win rate by player seat | 23.8% / 24.8% / 21.1% / 21.6% |

No seed was stalled. The remaining 913 games ended with a winner. The 87 draws reached the configured 200-round limit.

The simulator also counted terminal player inventories with zero units of each resource: wood 770, brick 1,435, ore 1,086, wheat 205, wool 168, and water 474. These are counts across player inventories at game end, including draws, rather than counts of games or turn-by-turn shortages.

## Interpretation and follow-up

Evenly rotating the starting seat keeps the per-seat win rates within a 3.7 percentage point range in this batch. Seat two has the highest rate, so seat-order effects should be monitored in future batches. The high brick and ore zero-inventory counts suggest those resources are worth inspecting in economy telemetry, but terminal inventories alone do not establish that they constrained play.

All players used the same balanced AI policy. This run does not assess strategy matchups, human experience, different world-generation settings, or the effect of proposed rules changes. The seed range and counts above make the baseline repeatable.
