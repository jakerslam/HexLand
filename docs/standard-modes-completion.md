# Standard modes completion record

## Current evidence

| Area | Previous state | Current state | Evidence and limits |
| --- | --- | --- | --- |
| Classic rules | Integrated | Integrated, stronger fixtures | Setup order, spacing, card timing and active-turn victory regressions. Other edge cases remain unverified. |
| Seafarers | Integrated presets | Integrated, stronger scenario setup and AI | [Rule index](standard-rule-coverage.md), [parity notes](seafarers-parity.md). Automatic ports and local hidden world data remain limitations. |
| Cities & Knights | Integrated | Integrated, improved construction interface | [Build and upgrade browser evidence](visuals/cities-knights/build-interface/). Individual progress-card interactions need further fixtures. |
| Traders & Barbarians | Experimental playable scenarios | Integrated experimental scenarios | [Scenario reports](traders-barbarians-readiness.md). Generated geometry and some voting details are adapted. |
| Explorers & Pirates | Experimental | Integrated experimental scenarios | [Scenario and simulation report](explorers-pirates.md). Full manual parity and physical board geometry remain unverified. |
| Interface | Mixed controls | Shared expedition dropdowns and upgrade comparisons | [Scenario previews](scenario-previews.md), [browser checks](../scripts/expedition-controls-browser-check.ts). Desktop and emulated mobile checks passed. |
| Deployment | Local artifact workflow | Protected development deployment operational | [Development workflow](https://github.com/jakerslam/HexLand/actions/runs/50389848213) succeeded for e64cabc. Private alpha promotion remains separately gated and protected. |

## Seeded simulations

The following 100-game runs use seeds 62000–62099, four balanced AI players and a 500-turn limit. Seafarers uses the integrated preset and Traders & Barbarians uses its default Rivers scenario. These runs measure completion and accounting, and do not establish official parity.

| Mode | Completed | Accounting violations | Mean rounds |
| --- | ---: | ---: | ---: |
| [Classic](benchmarks/standard-completion/classic.json) | 100 | 0 | 22.45 |
| [Seafarers](benchmarks/standard-completion/seafarers.json) | 100 | 0 | 36.24 |
| [Cities & Knights](benchmarks/standard-completion/citiesKnights.json) | 100 | 0 | 34.90 |
| [Traders & Barbarians](benchmarks/standard-completion/tradersBarbarians.json) | 100 | 0 | 19.38 |

The previous Seafarers run completed 97/100. Seeds 62015, 62025 and 62059 timed out; two remained unresolved at 2,000 turns. The new AI fallback trades surplus toward an available city or development card while reserving the target costs. All three seeds complete within the repeated batch. [Before](benchmarks/standard-completion/seafarers-before.json) · [Extended before](benchmarks/standard-completion/seafarers-extended-before.json).

Additional scenario runs are recorded in the [benchmark directory](benchmarks/). The five Explorers & Pirates scenarios each completed 100 attempts in the earlier three-player run, and 20 each in the two-player run.

After the merchant placement and AI changes, the [Cities & Knights regression run](benchmarks/standard-completion/citiesKnights-merchant-regression.json) completed 100/100 games with zero resource accounting violations and a mean of 34.72 rounds.

The [Alchemy regression run](benchmarks/standard-completion/citiesKnights-alchemy-regression.json) completed 100/100 games with zero accounting violations and a mean of 34.25 rounds. The AI now selects Alchemy dice before rolling and can resolve Espionage and Guild Dues through the existing command validation.

Pillaged cities without an available settlement piece now score and produce as settlements, cannot fund developments, and can be restored for free before other city upgrades. The [regression fixture](../packages/engine/test/citiesKnights.test.ts) covers scoring, production, restoration and Medicine restrictions. This follows the [2025 rulebook](https://www.catan.com/sites/default/files/2025-03/CN3087%20CATAN%E2%80%93Cities%26Knights_%20Rulebook.pdf#page=11).

The [post-restoration-fix simulation](benchmarks/standard-completion/citiesKnights-ruin-regression.json) completed 100/100 games with zero accounting violations, averaging 34.83 rounds.

The reserved city piece is displayed on its side when pillaged. [Desktop detail](visuals/cities-knights/pillaged-city/detail-desktop.png) · [Desktop board](visuals/cities-knights/pillaged-city/board-desktop.png) · [Mobile](visuals/cities-knights/pillaged-city/board-mobile.png). The browser fixture is synthetic and does not establish human playtest quality.

AI now places its strongest eligible Treason knight, prioritizes useful defender rewards, and selects goods to discard using its own needs. The [decision regression](benchmarks/standard-completion/citiesKnights-decisions-regression.json) completed 100/100 games with zero accounting violations, averaging 34.83 rounds.

## Delivery and verification

- [Victory timing fix](https://github.com/jakerslam/HexLand/commit/2221fd6)
- [Rule coverage index](https://github.com/jakerslam/HexLand/commit/f013e47)
- [Upgrade popups](https://github.com/jakerslam/HexLand/commit/5f5c021)
- [Cross-mode compatibility](standard-mode-compatibility.md)
- [Performance and visual limitations](phase2-validation.md)
- [Expedition production-roll fix](https://github.com/jakerslam/HexLand/commit/918226a)
- [City improvement world display](visuals/cities-knights/build-interface/ck-development-world-desktop.png) · [Mobile](visuals/cities-knights/build-interface/ck-development-world-mobile.png)

City improvement displays represent each player's track once beside a deterministically selected owned city. The city is a visual location only. All owned cities share the player's authoritative development levels. Displays update on upgrades and can be selected in inspection mode to open the matching popup. If the selected city is lost, the displays move to another owned city.

Type checking, alpha build and the automated test suite passed locally. Desktop and landscape-emulated mobile browser checks covered selected setup and Cities & Knights upgrades. The production browser check also selected a city improvement display on desktop. A fixed production build passed expedition setup, first production roll, save, refresh and reload on both viewports. A projection regression test checks equal top-down hex edge lengths across phone and desktop aspect ratios. This does not establish the cause of the photographed visual distortion. Complete human browser matches, physical-device performance, and independent rules verification remain open. See the rule index for per-rule status.

Protected development deploys through the [validated workflow](../.github/workflows/deploy-development.yml). Private alpha promotion remains separately gated by the [alpha workflow](../.github/workflows/alpha-artifact.yml) and its environment configuration. No unprotected deployment was made. The hosted alpha may lag development.

Variable Cloth for Catan now shuffles the mainland, preserves village locations and prompts for the starting robber. [100 games](benchmarks/seafarers-balance/cloth-variable-100.json) completed with zero invalid AI actions. [Desktop](evidence/cloth-variable/desktop.png) · [Mobile](evidence/cloth-variable/mobile.png).

Espionage now commits the card before revealing the opponent’s choices. [The regression fixture](../packages/engine/test/espionage.test.ts) covers authorization and replay. The [100-game Cities & Knights run](benchmarks/standard-completion/citiesKnights-espionage-regression.json) completed all games. [Award tie fixtures](../packages/engine/test/awardTies.test.ts) cover Longest Road and Largest Army transfers.

Guild Dues also requires commitment before revealing goods. [Desktop interaction](evidence/guild-dues/committed-choice.png) and [100-game regression](benchmarks/standard-completion/citiesKnights-guild-regression.json) passed.

### Complete browser sessions

[Results and method](assets/standard-browser-matches/results.json) record desktop browser games reaching the victory dialog in Classic, Seafarers and Traders & Barbarians. The [Cities & Knights session](assets/cities-knights-validation/browser-match.json) also reached victory. These sessions use AI-controlled players and accelerated turn delays. They verify the browser lifecycle, and do not establish human playability or physical-device performance.

[Classic](assets/standard-browser-matches/classic-victory.png) · [Seafarers](assets/standard-browser-matches/seafarers-victory.png) · [Traders & Barbarians](assets/standard-browser-matches/tradersBarbarians-victory.png).

The [reproduction script](../scripts/standard-browser-matches.ts) uses a running development server on port 4173. All five Explorers & Pirates scenarios also reached victory and returned to the menu in [desktop browser sessions](assets/standard-browser-matches/explorers-pirates-result.json). [Scenario screenshots](assets/standard-browser-matches/) and the [reproduction script](../scripts/expedition-browser-match.ts) are available. Separate [desktop and mobile setup and save checks](../scripts/expedition-controls-browser-check.ts) cover touch-sized layouts. The [player-type check](../scripts/expedition-seat-browser-check.ts) verifies a second human can take a setup turn and that the choice is saved.

### Additional Cities & Knights interaction validation

The Trade Metropolis now uses an arcaded exchange, striped market canopies and an open roof lantern. Its editable collection, full and distant runtime exports were regenerated. [Matched before](visuals/phase2/trade-metropolis-before.png) · [After](visuals/phase2/trade-metropolis-after.png) · [Runtime with city](visuals/phase2/trade-metropolis-runtime.png). The source can be rebuilt selectively with `HEX_CITIES_EXPORT_ONLY=metropolis-trade` when running `scripts/blender/build-cities-architecture.py` in Blender.

The Politics Metropolis adds a civic pediment, columned portico and ceremonial stairs. The Science Metropolis adds a reading court, water channel and telescope. Both have updated full and distant exports. [Politics before](visuals/phase2/politics-metropolis-before.png) · [After](visuals/phase2/politics-metropolis-after.png) · [Runtime](visuals/phase2/politics-metropolis-runtime.png) · [Science before](visuals/phase2/science-metropolis-before.png) · [After](visuals/phase2/science-metropolis-after.png) · [Runtime](visuals/phase2/science-metropolis-runtime.png).

Improvement artwork now distinguishes the trading exchange and guild lantern, church and cathedral spires, abbey bell tower, open theater court and university armillary. The affected runtime models and UI thumbnails were rebuilt. [Previous contact sheet](visuals/cities-knights/improvement-contact-sheet-before.png) · [Updated contact sheet](visuals/cities-knights/improvement-contact-sheet.png). Select thumbnail exports with `HEX_CK_THUMBNAILS` when running `scripts/blender/render-cities-thumbnails.py`.

Deserter now preserves the readiness of a transferred active knight. Espionage can be declined after inspection, and multiple Merchant Fleet cards retain their respective trade benefits. Commercial Harbor offers can be made later in the same turn, once per opponent. The [100-game Harbor regression](benchmarks/standard-completion/citiesKnights-harbor-regression.json) completed all games, averaging 38.81 rounds. These focused fixtures follow the [2025 rulebook](https://www.catan.com/sites/default/files/2025-03/CN3087%20CATAN%E2%80%93Cities%26Knights_%20Rulebook.pdf) and [official FAQ](https://www.catan.com/faq/cities-knights). Independent parity review remains open.

### Expedition ship inspection and Taxation

The expedition HUD can highlight owned ships and open their cargo manifests by selecting the ship on the map or from the accessible list. Movement and capacity use the engine's shared calculations. The [desktop and mobile browser check](../scripts/expedition-ship-manifest-browser-check.ts) verifies desktop map selection, mobile list selection and manifest contents. [Desktop](evidence/expedition-ship-manifest/desktop.png) · [Mobile](evidence/expedition-ship-manifest/mobile.png). The AI shares the engine’s capacity and sailing budget calculations and can purchase additional movement when a useful destination remains.

Taxation now rejects sea hexes and requires the first invasion. The [regression fixture](../packages/engine/test/taxation.test.ts) verifies rejection leaves state unchanged. This follows the [2025 Cities & Knights rulebook](https://www.catan.com/sites/default/files/2025-03/CN3087%20CATAN%E2%80%93Cities%26Knights_%20Rulebook.pdf#page=16).

Alchemist now rejects a second selection for the same roll, and Treason rejects invalid knight strengths. [Alchemist fixture](../packages/engine/test/alchemy.test.ts) · [Treason fixture](../packages/engine/test/deserter.test.ts). The complete local suite passed 322 tests.

### Deferred computer players

The main menu defers the AI runtime and spectator panel until gameplay. In matched local alpha builds the entry JavaScript changed from 1,693.27 kB to 1,653.39 kB uncompressed, with a separate 38.86 kB AI chunk. The [production browser check](../scripts/lazy-ai-browser-check.ts) verified the AI chunk was absent at the menu, loaded on entering a saved match, and executed a setup action. This does not split the authoritative engine by mode.

The [post-sailing-AI simulation](validation/expedition-sailing-simulation.jsonl) completed 20/20 games in each of the five expedition scenarios with zero resource-accounting violations. The [knight displacement fixture](../packages/engine/test/knightMovement.test.ts) checks blocked retreat paths and preserved activation.

City development upgrades now keep the comparison open and confirm the authoritative new level, including newly unlocked abilities and metropolis acquisition. [Desktop](evidence/ck-upgrade-confirmation/ck-upgrade-completed-desktop.png) · [Mobile](evidence/ck-upgrade-confirmation/ck-upgrade-completed-mobile.png). The browser check verifies the next upgrade is available after confirmation.

### Scenario simulation coverage

The [scenario summary](benchmarks/standard-scenarios/summary.json) records 100 deterministic attempts per supported Seafarers, Traders & Barbarians and Explorers & Pirates scenario. All 1,900 attempts completed with zero recorded accounting violations. The Seafarers and Traders & Barbarians runs used four AI players, including player-selected ports for New World. Expedition runs used three AI players and additionally checked cargo ownership, capacity, gold and movement. Per-seed reports are in the same directory.

Reproduce with `bash scripts/run-standard-scenario-benchmarks.sh /tmp/hex-standard-runs` followed by `python3 scripts/collect-standard-scenario-reports.py /tmp/hex-standard-runs`. These simulations validate completion under the tested configurations. They do not establish independent official-rule parity or replace human playtesting.

### Progress-card no-effect regression

The [100-game Cities & Knights regression](benchmarks/standard-completion/citiesKnights-no-benefit-regression.json) completed all games, averaging 34.82 rounds, with zero recorded accounting violations or invalid AI actions. This follows the no-benefit play and AI selection changes.

### Standard match replays

Classic, Seafarers, Cities & Knights and Traders & Barbarians saves now retain
the initial state for deterministic command playback. Open a save's **Replay**
button to step, seek or play its history. **Export replay** is available in
in-game settings and on the victory screen. Import a JSON file from the Load
Game screen. Exported replays contain private information for all players, so
share them only with trusted recipients. Older saves remain loadable and begin
a partial recording at the restored position. Explorers & Pirates retains its
separate expedition replay format.

Validation uses `apps/web/test/standardReplay.test.ts` and
`scripts/standard-replay-browser-check.ts` for serialization, rejection and
desktop/mobile playback.

Explorers & Pirates replays can also be opened from a saved game or imported
from **Settings → Open replay** on the main menu. Both formats support playback,
stepping and seeking. The expedition viewer uses the player-facing world
projection. [Desktop/mobile replay check](../scripts/expedition-replay-browser-check.ts)
covers importing and stepping a recorded setup action.

Older expedition saves without a replay can resume recording from their saved
state. These exports are labeled as resumed recordings and include the saved
authoritative state. [Regression fixture](../packages/engine/test/expeditionReplayResume.test.ts).

[Full AI match replay fixtures](../packages/ai/test/standardReplay.test.ts)
compare complete reconstructed states for Classic, Seafarers, Cities & Knights
and Traders & Barbarians. AI no longer mutates history outside the dispatcher.

### Shared player guidance

All standard modes expose contextual guidance with a persistent Settings toggle for optional hints. Required decisions remain accessible when hints are off. Expedition guidance uses the same prompt and only public scenario and phase information. [Desktop and mobile check](../scripts/contextual-guidance-browser-check.ts) verifies the toggle and required setup instructions. Type checking, 341 TypeScript tests and the alpha build passed locally.

### Mobile-sized full matches

The [mobile browser check](../scripts/mobile-standard-browser-matches.ts)
starts each of the five modes from the new-game menu, runs an all-AI match to
victory, verifies the completed match is saved, and returns to the menu.
[Results and screenshots](benchmarks/mobile-standard-browser/results.json)
cover Chromium landscape emulation at 844 × 390 with touch and reduced motion.
AI presentation delays are accelerated. These runs do not measure physical
phone performance or replace human playtesting.

Run with `pnpm exec tsx scripts/mobile-standard-browser-matches.ts` against
the web server, setting `HEX_URL` and optionally `CHROMIUM_PATH`. Set
`HEX_MODE` to a mode title to run just that mode.

### Cities & Knights progress card legality

Irrigation and Mining now require an adjacent matching terrain hex. Their
rewards count each hex once even when multiple owned buildings border it.
Encouragement requires at least one inactive owned knight. These checks
follow the [official progress card clarification](https://www.catan.com/faq/cities-knights)
that a card with a known lack of effect cannot be played. The
[regression fixtures](../packages/engine/test/citiesKnights.test.ts) cover
rejection without mutation and successful effects. Sabotage and Wedding also
require an opponent meeting their respective public victory-point conditions.
Unknown opponent card holdings remain hidden. The
[no-benefit fixture](../packages/engine/test/noBenefitProgress.test.ts) covers
these rejections. The
[100-match regression](benchmarks/standard-completion/citiesKnights-progress-legality.json)
completed all games.

### Developed-board production performance

The [five-mode production preview sample](benchmarks/standard-developed-browser/results.json)
uses seeded, AI-developed saves at low graphics quality and a 1280 × 800
viewport. On the tested Apple M3 Pro Metal browser backend, the five-second
samples reached approximately 60 RAF frames per second. WebGL instrumentation
recorded about 621, 769, 907, 696 and 393 draw calls per RAF frame for
Classic, Seafarers, Cities & Knights, Traders & Barbarians, and Explorers &
Pirates respectively. Results include frame-time percentiles, resource transfer
sizes, heap estimates, AI time and save serialization time. They do not measure
GPU time, physical phones or long-session memory growth.

Ambient farmers now share instanced geometry and contact shadows while keeping
their individual movement anchors. In the matched [after sample](benchmarks/standard-developed-browser/after-farmer-instancing.json),
draw calls per RAF frame changed from 621 to 529 in Classic, 769 to 757 in
Seafarers, 907 to 817 in Cities & Knights, 696 to 571 in Traders & Barbarians,
and 393 to 352 in Explorers & Pirates. Both runs remained near the 60 Hz
display ceiling, so they do not establish a frame-rate gain.

Settlement residents now use the same batching. The [final sample](benchmarks/standard-developed-browser/after-resident-instancing.json)
recorded 510, 734, 795, 549 and 330 calls per RAF frame respectively.
The [resident test](../packages/renderer/src/animation/settlementActivity.test.ts)
checks bounded population, disposal and unchanged game state.

Run `pnpm exec tsx scripts/standard-developed-performance.ts` against a
production preview. Set `HEX_URL` and `CHROMIUM_PATH` as needed. The script
loads each fixture through the save UI and samples browser rendering. The
transfer total covers resource timing entries, excluding the document request.

### Match length in New Game

The mode picker displays a planning estimate from the recorded AI match
lengths when a matching scenario benchmark exists. Human time assumes
3–5 minutes per full-table round and is not a measured human duration.
Expedition turn counts are divided by the three benchmark players to
estimate full-table rounds. Custom or unmeasured scenarios omit the estimate.

Regenerate the small UI data file with
`node scripts/generate-match-lengths.mjs`, or verify it with
`node scripts/generate-match-lengths.mjs --check`.
[Desktop](evidence/match-length/desktop.png) ·
[Emulated mobile](evidence/match-length/mobile.png).

### Save continuity and manual references

Expedition autosaves flush on page exit and serialize with manual saves. The
[desktop and mobile check](../scripts/expedition-autosave-browser-check.ts)
restores a recently placed piece after a page lifecycle event. Browser
shutdown can still interrupt asynchronous storage writes.

The Cities & Knights manual now includes all fifteen development buildings,
their commodity costs and the progress card effects by track. The manual
keeps its close control visible while scrolling. [Desktop](evidence/cities-manual/desktop.png)
· [Mobile](evidence/cities-manual/mobile.png) · [Browser check](../scripts/cities-manual-browser-check.ts).

Expedition results include a public score breakdown for settlements, harbors
and missions. The [score fixture](../packages/engine/test/expeditionScore.test.ts)
checks agreement with the victory calculation.

### City inspection and defender rewards

City details can be opened for any player's city during inspection. Opposing
cities and views outside the active action phase are read-only and omit private
commodity inventories. The [browser check](../scripts/city-inspection-browser-check.ts)
covers desktop and landscape touch emulation.

When tied defenders choose progress cards, exhausted stacks are now excluded.
If an earlier defender takes the last available card, remaining empty choices
are removed and play resumes. The [regression fixture](../packages/engine/test/defenderRewards.test.ts)
covers the shared last-card case. This is an automated edge-case check, and
physical tabletop verification remains outstanding.

The [defender-reward regression](benchmarks/standard-completion/citiesKnights-defender-rewards-regression.json)
completed 100/100 seeded Cities & Knights matches, seeds 67200–67299,
with no stalls. The script records outcomes and mechanic counts, and does not
independently measure resource conservation.

### Standard-mode release gates

These are evidence-based gates for promotion, separate from availability in
the development picker. No mode has independent physical-device or human
playtest sign-off in this record.

| Mode | Integrated evidence | Remaining gate |
| --- | --- | --- |
| Classic | [Rule fixtures](standard-rule-coverage.md), [browser victory](assets/standard-browser-matches/classic-victory.png), [100 simulations](benchmarks/standard-completion/classic.json) | Independent rules and human-device review |
| Seafarers | [Scenario rule index](standard-rule-coverage.md), [browser victory](assets/standard-browser-matches/seafarers-victory.png) | Scenario-specific parity and physical-device review |
| Cities & Knights | [Browser victory](assets/cities-knights-validation/browser-match.json), [upgrade UI](cities-knights-build-interface.md), [100 simulations](benchmarks/standard-completion/citiesKnights-defender-rewards-regression.json) | Remaining card interactions and independent rules review |
| Traders & Barbarians | [Scenario report](traders-barbarians-readiness.md), [browser victory](assets/standard-browser-matches/tradersBarbarians-victory.png) | Adapted geometry and voting rules require review |
| Explorers & Pirates | [Scenario report](explorers-pirates.md), [ship inspection](evidence/expedition-ship-manifest/desktop.png) | Physical board parity, human playtesting and full interaction review |

Browser victories use automated players. Mobile screenshots and interaction
checks use emulation. Protected development deployment does not promote a
revision to private alpha.

The [accounting benchmark](benchmarks/standard-completion/citiesKnights-accounting-100.json)
completed 100/100 games with zero resource or commodity accounting violations.
The simulator checks commodity bank plus player holdings after each AI turn.
