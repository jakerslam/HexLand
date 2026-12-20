# Native client parity matrix

Three.js remains the production reference. Status describes the Unreal client
at this checkpoint. Functional equivalence applies only to the stated boundary.
Visual equivalence requires matched visual review and is not inferred from an
import or test passing.

| Capability | Status | Evidence and remaining work |
| --- | --- | --- |
| Five mode catalogs | Functionally equivalent | Shared constructors and catalog tests. Native menu exposes all five modes. |
| Scenario generation | Functionally equivalent | Same seeded TypeScript constructors. Catalog test covers every entry. |
| Logical topology | Functionally equivalent | Native consumes stable world IDs and edges. Regional projection leaves the graph intact. |
| Concealed territory | Partial | Hidden tiles use fog and local revelation. Full per-player security review remains. |
| Layered geography | Partial | Shared samples, seam blending and terrain placement. See native terrain tests. |
| Spherical regions | Partial | Projected positions and normals. Global globe remains a separate overview. |
| Continuous globe zoom | Partial | Opt-in native camera interpolates to the globe and back. Native smoke test passes. Exact surface overlay and seamless close-up traversal remain unverified. See [visual studies](VISUAL-STUDIES.md). |
| Camera and selection | Partial | Strategic, regional, ground, settlement and globe views. Native picking and target menus work. |
| Classic actions | Partial | Native automated match finishes. Human full-match usability remains unverified. |
| Seafarers actions | Partial | Native automated match finishes. Scenario-specific manual coverage remains unverified. |
| Cities & Knights actions | Partial | Native automated match finishes. Detailed decisions and knight presentation have targeted tests. |
| Traders & Barbarians actions | Partial | Native automated match finishes. Full manual logistics review remains. |
| Explorers & Pirates actions | Partial | Native automated match finishes. Setup is preplaced; movement and cargo UI remain partial. |
| Authoritative validation | Functionally equivalent | Commands pass through the shared engine. Native actors cannot resolve rules. |
| Incremental updates | Functionally equivalent | Five automated matches report one terrain build each. Map switching rebuilds terrain. |
| Local save and load | Partial | Shared bridge save format and native quick slot. Broad manual restoration coverage remains. |
| Static model import | Functionally equivalent | 257 selected runtime meshes resolve. Individual submeshes and placement need review. |
| Material assignments | Improved | 136 slots restored on 18 rigid animated imports. Fresh-process scan finds no default slots on selected meshes. |
| Ownership tint | Improved | Imported color parameters retained. Material comparison shows recovered city and windmill detail. |
| Road surface | Improved | Persistent terrain-sampled paving with bevels. Legacy comparison remains available. |
| Cavalry | Partial | Paired mounts and riders, active and inactive poses, terrain-sampled motion. Authored mounting transitions remain incomplete. |
| Animated architecture | Partial | Rigid clips restored for 18 assets. Construction and attachment review remains. |
| Water and coast | Partial | Native shoreline ribbons and water. Surface appearance and waves differ from the web reference. |
| Vegetation | Partial | Instanced foliage and optional studies. Close-up density and material fidelity differ. |
| Weather and audio | Partial | Native day/night, cloud and wind controls work. Production weather, audio and cloud quality remain incomplete. |
| Collision and attachments | Partial | Terrain selection works. Comprehensive per-asset collision and attachment verification remains. |
| Performance | Partial | Native developed-board profiles and opt-in lighting trials exist. Strategic lighting reduces measured GPU time, with visual tradeoffs. See [visual studies](VISUAL-STUDIES.md). |
| Distribution | Partial | Local editor runtime works. Native packaging and streaming require separate validation. |

Evidence lives in [runtime captures and reports](../results/standard-unreal/),
[automated tests](.), [material verification](migration/rigid-material-verify.json)
and [selected-mesh scan](migration/asset-material-scan.json).

## Matched developed-board comparison

The [Three.js capture](../results/standard-unreal/three-citiesKnights-developed-comparison.png)
and [Unreal capture](../results/standard-unreal/citiesKnights-developed-comparison.png)
use the same Cities & Knights seed 123 state, SHA-256
`72c9cd4903bb629f888bbd7d05037e875ec977ff0b20bcfde5bd4cb0bd4e99cd`.
Both use a 1280 × 800 viewport and approximately matched strategic orientation.
Projection and framing differ, and Unreal's southern edge is clipped in this
capture. Native water is brighter and flatter, vegetation sparser, and mountain
surfaces smoother than the production reference. These remain visual regressions.

### Hardware measurements

On the same M3 Pro, 19.2 GB machine, visible Chrome Metal measured 8.33 ms
mean (p50 8.3, p95 9.1, p99 9.2) over 300 requestAnimationFrame intervals.
Native Metal measured 23.14 ms mean (p50 22.59, p95 25.70, p99 48.95)
over the last 300 of 600 CSV frames, with a 60 FPS cap. Native GPU time
averaged 22.48 ms. Browser RAF and native engine frame times have different
measurement semantics and caps; this is one run per client, not a controlled
speedup claim. Native draw calls were unavailable. Browser startup includes
navigation and warmup; native startup includes editor launch and capture, so
startup numbers are not directly comparable.

Reports [Three.js](../results/standard-unreal/three-developed-profile.json) and
[Unreal](../results/standard-unreal/native-matched-profile.json).
Reproduce with the profile fixture generated by `prepare-native-profile.mjs`,
the local standard-preview Vite server on port 47939, then
`node experiments/engine-evaluation/benchmark-matched-three.mjs` and
`node experiments/engine-evaluation/unreal/profile-matched-native.mjs`.
The scripts require hardware Metal and a local Unreal installation.

### Mountain study

The opt-in `-HexMountainStudy` samples the shared mountain pigment field on a
denser terrain mesh and blends faceted normals into the native surface. The
[matched study capture](../results/standard-unreal/citiesKnights-mountain-study.png)
recovers darker rock and visible strata compared with the default native
capture above. Mountain shape and foothill integration still differ from the
production reference. The default remains unchanged pending artistic review.
Use `capture-standard.py --mountain-study --profile-fixture --comparison-view
--modes citiesKnights --scenario standard --suffix=-mountain-study` with the
local bridge running.

### Expedition setup interaction

Native Explorers & Pirates now presents the human player's harbor, settlement,
road and ship setup choices at their public map locations. The shared engine
validates each placement and the existing expedition AI resolves other players.
All five scenarios pass interactive setup fixtures. A native Land Ho! automated
match completed in 76 commands with one terrain build. Human full-match
usability and individual scenario visual review remain unverified.

### Expedition mission presentation

The native client displays revealed fish shoals, pirate lairs, spice markets and
the pirate using the migrated production assets. Resolved lairs disappear.
Occupied ships show a generic cargo load, which follows the ship's authored
movement path. Hidden sites never produce markers. The
[focused fish shoal capture](../results/standard-unreal/expedition-mission-focus.png)
comes from a native combined-scenario run. Seed 123 completed in 341 commands
with one terrain build, winner p1 on turn 75. The run exposed and prompted fixes
for fishing rolls, pirate victim selection, and corner-adjacent mission actions.
Individual cargo shape, docking and visual scale still need review.

### Paired card choices

Road Building now supports two sequentially legal roads, including a second
road connected through the first. Native card targeting shows the first
locations in gold and the second locations in blue. A player may still choose
one road where the rules permit. Inventor's two tile choices use the same
interaction. The engine validates the final command.

The native `-HexPairTest` fixture selected both roads and reconciled the result.
Unit tests also check Cities & Knights Road Building pairs against the engine.

### Orthographic strategic comparison

The opt-in `-HexOrthographic` camera uses orthographic projection for the
strategic view and returns to perspective for regional and ground views.
[The updated native capture](../results/standard-unreal/citiesKnights-orthographic-comparison.png)
matches the [Three.js fixture](../results/standard-unreal/three-citiesKnights-developed-comparison.png)
more closely in board framing. The camera width accounts for Unreal's viewport
axis scaling. Materials, water and vegetation still differ substantially.

The [orthographic native profile](../results/standard-unreal/native-orthographic-profile.json)
measured 59.65 ms mean, p50 42.30, p95 126.22 and p99 250.43 over 300 frames.
This run showed substantial stalls and should be repeated under controlled
machine load before drawing performance conclusions. It is separate from the
earlier perspective profile. The profiling script now selects orthographic
comparison mode. Reproduce the capture with `capture-standard.py --modes
citiesKnights --scenario standard --profile-fixture --comparison-view
--orthographic --suffix=-orthographic-comparison`.

### Native environment controls

The Environment panel switches between day and moonlit night, toggles cloud
presentation and cycles four wind speeds. These settings affect presentation
only. Clouds retain their seeded placement and do not appear in globe view.
The default remains daylight without clouds. `-HexNight` and
`-HexAtmosphere` enable the respective views at launch.

Matched native captures show [day](../results/standard-unreal/classic-day-atmosphere.png)
and [night](../results/standard-unreal/classic-night-environment.png).
The native `-HexEnvironmentTest` exercised the panel, lighting, cloud and wind
controls successfully. Reproduce the captures with `capture-standard.py --modes
classic --orthographic --atmosphere --suffix=-day-atmosphere` and add
`--night --environment-menu` for the night view. The general orthographic
camera now uses the same viewport correction as comparison mode.

Cloud sprites and night water remain less convincing than the Three.js
environment. The controls are an experimental native presentation, and the
lighting and cloud appearance still need artistic review.

### Ship wake study

The opt-in `-HexShipWakes` study samples authoritative expedition ship
movement paths to draw two short-lived, tapered wake ribbons. It leaves
movement costs and state untouched. The native Land Ho! `-HexShipMotionTest`
with `-HexShipWakes -HexShipWakeCapture` created wake geometry and completed
the movement test. The wake is difficult to distinguish in the captured
strategic view and needs further visual refinement before default integration.
