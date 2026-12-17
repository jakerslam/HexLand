# Seafarers implementation and parity

HexLand currently ships one integrated Seafarers mode. Classic remains independent. This is a progress matrix, not a claim of complete official scenario parity.

## Mechanics

| Mechanic | Status | Notes |
| --- | --- | --- |
| Ships and shipping routes | Implemented | Owned endpoints, relocation of open ships, closed routes and pirate blocking. |
| Islands and exploration | Implemented with adaptations | Seeded connected land groups, concealed land and discovery rewards. The integrated map is HexLand's own scenario. |
| Gold fields | Implemented | Choose an available bank resource for production or discovery. |
| Pirate movement | Partial | Pirate relocation and theft from adjacent ship owners work. |
| Warships and fortress conquest | Missing | No conversion, pirate fleet or conquest resolution yet. The lair is a landmark. |
| Neutral villages | Partial | Optional seeded neutral landmarks and reserved nodes. |
| Cloth trade | Optional adaptation | Owned ship connections establish persistent trade; matching production numbers award cloth, two cloth give one point. Disabled by default. Village stocks and shared reserve are finite. No complete official scenario setup. |
| Wonders | Implemented as adaptation | Five original landmarks, staged construction, per-wonder requirements and alternative victory conditions. Balance needs review. |
| Scenario configuration | Partial | Independent modules can be overridden at game creation. No complete scenario preset selector. |
| Saved games | Compatible with existing saves | Optional state fields have defaults. Concealed geography is presentation-level knowledge, not a multiplayer security boundary. |

## Official scenarios

The [2025 CATAN Seafarers rulebook](https://www.catan.com/sites/default/files/2025-03/CN3083%20CATAN%E2%80%93Seafarers%20Rulebook%202025%20secured%20reduced.pdf) is the reference for official scenarios. Scenario-specific maps, scoring and setup still need implementation and verification.

| Scenario | HexLand coverage |
| --- | --- |
| Heading for New Shores | Shipping and overseas rewards available; exact setup and scoring pending. |
| The Four Islands | Procedural islands available; official island bonuses and map pending. |
| The Fog Islands | Discovery and rewards available; exact setup pending. |
| Through the Desert | Land expansion available; official map and bonus rules pending. |
| The Forgotten Tribe | Neutral landmark infrastructure only; official gifts and map pending. |
| Cloth for Catan | Optional adapted cloth trading; official setup and restrictions pending. |
| The Pirate Islands | Pirate movement only; warships, fleet and fortresses pending. |
| Wonders of Catan | Adapted wonders available; official requirements and scoring pending. |
| New World | Seeded archipelago available; official free-form setup pending. |

## Architecture and limitations

World geometry is seeded independently of production tokens. Discovery is validated in the engine. Routes touching concealed terrain cannot be built until that terrain is revealed, avoiding stranded ships. Ports do not generate on concealed coast edges. The renderer uses procedural landmarks and keeps gameplay ownership in the engine. Discovery still updates the world's elevation data; localized GPU updates and long-session profiling need further work.

Modules are resolved in content and saved with the expansion state. Existing saves without optional cloth state retain their original behavior. The optional cloth adaptation reserves individual nodes, not entire village islands. Relationships persist after establishment.

## Validation and balance

The 20-seed Classic control completed all 20 games, averaging round 26. The 100-seed balanced-AI Seafarers run starting at 42851 completed 97 games within 500 AI turn-processing steps. Outcomes were 50 wonder-lead victories, 35 completed-wonder victories, 12 ordinary point victories and 3 timeouts. Average round count was 42.83. Timeouts were seeds 42881, 42902 and 42943. This strongly suggests reviewing wonder dominance before treating the mode as balanced. These are simulation results, not a measurement of human play.

Run `node --import tsx apps/simulator/src/benchmark.ts seafarers 100 42851 500 balanced` to reproduce. The output includes individual game outcomes and events. Aggregate reports are in `docs/benchmarks/`. The benchmark does not measure GPU performance or memory stability.

## Asset provenance

The village and wonder landmarks added here are original procedural geometry in the renderer. No proprietary CATAN artwork is embedded. No new Blender-authored naval assets or third-party textures were added in this pass. Three.js is used under its existing MIT license. Future imported assets need their source, license and attribution recorded alongside the assets.

## Remaining work

Complete warship conversion, pirate movement, fortress conquest and their presentation and AI; implement official scenario presets and restrictions; evaluate cloth and wonder balance; finish the Naval Studio, editable Blender assets and localized discovery rendering. Capture representative browser matches and motion recordings, and measure rendering cost and long-session memory on desktop and mobile. Review the three timed-out seeds before claiming completion.

## Browser inspection

Headless Chromium opened a new Seafarers game at desktop (1200 × 800) and mobile (390 × 844) sizes. Screenshots are in `docs/assets/seafarers-validation/`. The mobile page had no horizontal overflow. A coordinate-based setup click did not place a settlement, so complete browser matches and interaction validation remain outstanding.
