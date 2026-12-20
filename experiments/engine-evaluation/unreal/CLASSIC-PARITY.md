# Native Classic interaction increment

The Unreal client starts Classic with one human and two AI players. Select a colored marker to submit the nearest legal placement. The HUD shows phase, active player, resources and points. Use Roll / End turn or Enter to advance. B, R and U remain available for selected targets.

| Capability | Unreal status | Evidence |
| --- | --- | --- |
| Scenario generation and regional geography | Functionally equivalent | Shared constructors and existing migration tests |
| Classic setup | Functionally equivalent at bridge | Human placements and AI setup exercised at seed 123 |
| Rolling and ending turns | Partial | Shared engine commands; native button added |
| Construction | Partial | Legal markers and validated commands for settlements, roads and upgrades |
| AI | Partial | Shared heuristic executes opposing turns in bounded batches |
| Trades, development cards, robber and discard decisions | Partial | Native paginated action menu exposes engine-validated bank trades, card actions, robber destinations and discard suggestions; free-form discards and two-road card combinations remain limited |
| Visual parity and performance | Partial | Existing comparison captures. New HUD capture stalled during native rendering and remains unverified. |

Three.js remains the production client. A bridge-only Classic run at seed 123 reached the engine finished phase after 63 human commands with AI turns. This does not verify native interaction or a human-played match. Quick-save restoration matched the bridge state after a setup placement. Native quick-save/load interaction, complete expansion decision coverage, globe overview and matched performance measurements remain unverified. The bridge serves local development only. The next priority is native visual verification, full discard and development-card selection, expansion decision dialogs and save restoration.

Native distribution requires a packaged platform build and the simulation service. Browser access would require a separate streaming or supported web delivery solution, with GPU hosting and additional operational costs for streaming. Production deployment remains subject to release approval.

The Actions menu also projects validated expansion decisions and expedition cargo, movement and construction options. These menus are partial, with limited trade negotiation, discard choices and multi-step movement. Quick save writes the current local bridge session to `Saved/HexLandSessions/quick-save.json` under the Unreal project. Quick load restores that slot and rebuilds geography.
