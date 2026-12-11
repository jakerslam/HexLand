# Balance report

## 500-match stabilization sample

Run on 2026-12-10 with `cd apps/simulator && ./node_modules/.bin/tsx src/index.ts 500 42851`.

- Seeds: 42851–43350; standard 19-hex map; four identical balanced heuristic AIs.
- All 500 matches completed; none hit the simulator guard. 451 had a winner and 49 ended in a round-200 draw.
- Match length: 12–200 rounds; median 21; mean 38.6. The long tail is caused by the round-limit draws.
- Win rate by seat: seat 1 28%, seat 2 23%, seat 3 20%, seat 4 19.2%. The first seat has a measurable advantage in this sample and merits investigation.
- Average final points by seat: 6.21, 5.93, 5.64, and 5.62.

Among the 2,000 player-match samples, players ended with zero brick 677 times (33.9%), zero ore 554 (27.7%), zero wood 392 (19.6%), zero water 214 (10.7%), zero wheat 88 (4.4%), and zero wool 60 (3.0%). Brick and ore are the clearest resource bottlenecks in this initial heuristic.

These results measure seat order and resource pressure for one AI policy. They are not a comparison between distinct strategies and do not establish multiplayer balance. The 49 round-limit draws should guide follow-up work on production access and AI expansion choices.

## Earlier smoke run

The first 500-game attempt stopped 49 games at the simulator’s 800-call guard near the round limit. Raising the guard to cover the full ruleset limit turned those into completed draws; they were not game stalls. A single earlier match (seed 42851) completed in round 9 with seat 2 winning, but that result is too small to support balance conclusions.
