# Native Classic interaction increment

The Unreal client starts Classic with one human and two AI players. Select a colored marker to submit the nearest legal placement. The HUD shows phase, active player, resources and points. Use Roll / End turn or Enter to advance. B, R and U remain available for selected targets.

| Capability | Unreal status | Evidence |
| --- | --- | --- |
| Scenario generation and regional geography | Functionally equivalent | Shared constructors and existing migration tests |
| Classic setup | Functionally equivalent at bridge | Human placements and AI setup exercised at seed 123 |
| Rolling and ending turns | Partial | Shared engine commands; native button added |
| Construction | Partial | Legal markers and validated commands for settlements, roads and upgrades |
| AI | Partial | Shared heuristic executes opposing turns in bounded batches |
| Trades, development cards, robber and discard decisions | Missing native controls | Engine retains rules; native interaction remains to implement |
| Visual parity and performance | Partial | Existing comparison captures. New HUD capture stalled during native rendering and remains unverified. |

Three.js remains the production client. Native full match completion, save restoration, all expansion decisions, globe overview and matched performance measurements remain unverified. The bridge serves local development only. The next priority is explicit decision dialogs for discards, robber placement, trades and development cards, followed by a complete native match.

Native distribution requires a packaged platform build and the simulation service. Browser access would require a separate streaming or supported web delivery solution, with GPU hosting and additional operational costs for streaming. Production deployment remains subject to release approval.
