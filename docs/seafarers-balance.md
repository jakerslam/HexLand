# Seafarers balance investigation

## Method

The original balanced-AI run was reproduced over seeds 42851–42950, with a limit of 500 AI turn-processing steps per match. The first 20 seeds were then compared with identical seeds and rotating starting seats. Reports retain individual results and event totals in `docs/benchmarks/seafarers-balance/`. These are AI outcomes and do not establish human balance.

| Configuration | Complete | Lead | Completed wonder | Ordinary | Mean round | Median | Wonder stages |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline, first 20 | 20 | 12 | 6 | 2 | 40.5 | 34 | 63 |
| Higher thresholds | 20 | 4 | 12 | 4 | 47.1 | 43.5 | 94 |
| Escalating stages | 20 | 16 | 0 | 4 | 43.65 | 34 | 55 |
| Planned AI experiment | 20 | 12 | 6 | 2 | 40.5 | 34 | 63 |
| No lead victory | 20 | 0 | 15 | 5 | 48.65 | 50.5 | 103 |
| Combined | 19 | 0 | 2 | 17 | 58.25 | 57.5 | 88 |

The baseline 100 completed 97, with 50 lead, 35 completed-wonder and 12 ordinary victories; mean round 42.83. Wonder victories therefore accounted for 85% of all games. Increasing costs alone shifted players toward early lead victories. Disabling lead victories alone encouraged more completed wonders. The combined experiment uses stage multipliers 1, 1, 2, 2, removes lead victory and requires 10 ordinary points to win by completion. It is the default for new integrated games. The dedicated Wonders preset and old saves retain their previous settings. The planned-AI experiment did not improve the first 20 results and was not adopted.

These figures are a small sample. The combined case took longer and had one timeout. Further testing across strategies and human play is needed before treating balance as settled. Reports include resource totals and construction, discovery and route events where emitted. They do not yet measure every individual resource investment or human strategic diversity.

## Original timeouts

Seeds 42881, 42902 and 42943 reached the step limit at round 124. Each continued taking legal actions, with zero invalid-action or action-limit diagnostics and no repeated phase signature in the recorded trace. Final scores were respectively 3/7/4/9, 7/7/8/7 and 6/6/4/5. In the last 80 turns they made 8, 17 and 0 bank trades respectively. The first two made no new ordinary constructions in that window; the third built three cities. Recurring shortages and limited planning produced slow progress. These observations do not prove that no other deadlocks exist.

Run the benchmark with:

```sh
node --import tsx apps/simulator/src/benchmark.ts seafarers 100 42851 500 balanced
HEX_WONDER_EXPERIMENT=combined node --import tsx apps/simulator/src/benchmark.ts seafarers 20 42851 500 balanced
HEX_SEAFARERS_PRESET=pirate node --import tsx apps/simulator/src/benchmark.ts seafarers 20 42851 500 balanced
```

The benchmark explicitly selects the legacy baseline unless an experiment is supplied. The diagnostic script records per-step inventories and events; see `apps/simulator/src/diagnoseSeafarers.ts`. Full traces were inspected locally and are not committed due to size.

## Additional scenario runs

The following runs use seeds 42951–43000, rotating starting seats and a 500-step limit. They were collected during development before the final fleet-choice change. Individual results are stored alongside the balance reports.

| Scenario | Strategy | Completed | Timed out | Mean round | Accounting violations |
| --- | --- | ---: | ---: | ---: | ---: |
| Integrated | Strong | 48/50 | 2 | 56.46 | 0 |
| Cloth | Balanced | 46/50 | 4 | 60.98 | 0 |

The 20-seed exploration and cloth reports also completed 20/20 each. Those runs used the combined wonder experiment and predate the newer accounting diagnostics. Results do not establish that every scenario or strategy reliably finishes.

Additional 20-seed strong-AI runs completed 18/20 maritime, 20/20 exploration, 19/20 wonders, 20/20 cloth and 20/20 integrated games. The 50-seed Classic beginner run completed 49/50. All reported zero accounting violations. These runs predate the final pirate-specific setup changes. The latest pirate balanced-AI run completed only 9/20, timed out 11/20 and recorded 24 fortress conquests. Its zero accounting violations do not resolve the completion problem. The pirate scenario remains experimental.

The files named `hex-final-*`, `hex-classic-optimized-50.json` and `pirate-final-20.json` contain individual results. Earlier runs and controlled experiments represent different development revisions and should not be pooled as a single final-version success rate. AI planning now shares a breadth-first road traversal and prioritizes access to the assigned fortress during setup. The pirate preset no longer conceals the required sea route behind exploration fog.
