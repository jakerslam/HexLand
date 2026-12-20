# Standard maps in Unreal

The experimental UE 5.9 client consumes the same TypeScript scenario constructors and validated commands as the web game. The production Three.js client remains the rules and rendering reference. No Unreal gameplay rules are authoritative.

## Launch

From the repository root, install the workspace dependencies and start the bridge.

```sh
bash experiments/engine-evaluation/unreal/run-bridge.sh
```

Build the editor module with the installed Unreal version, then launch the runtime. The paths below match the macOS test machine.

```sh
UE="/Users/Shared/Epic Games/UE_5.9"
LAB="$PWD/experiments/engine-evaluation/unreal"
"$UE/Engine/Build/BatchFiles/Mac/Build.sh" HexLandLabEditor Mac Development -Project="$LAB/HexLandLab.uproject" -WaitMutex -NoUBA
"$UE/Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor" "$LAB/HexLandLab.uproject" '/Engine/Maps/Entry?game=/Script/HexLandLab.HexLandDemoMode' -game -windowed -HexLandRuntime -HexMode=classic -HexScenario=standard -HexSeed=123
```

Press F1 for the catalog. Click the left or right side of a row to cycle its value, then select Generate map. Scenarios and board sizes follow the existing scenario definitions. Geography can be legacy or a layered preset, with flat or spherical regional binding. Use V to cycle strategic, regional, first-person, settlement and globe views. The globe is a separate overview of the seeded planetary topology. V returns to the board. Use the mouse wheel to zoom and WASD to move the camera. Settlement view focuses on the nearest structure to the selection or map center. Click a location, then B, R or U to request a legal settlement, road or upgrade. Enter requests the available roll or end-turn action. Requests are validated by the local engine bridge.

The bridge listens on loopback. Set `HEX_UNREAL_PORT` when starting it and pass the matching `-HexBridgePort=PORT` to Unreal if the default 47933 is in use. It is a development adapter, not a multiplayer service.

The native client uses one human and shared AI for standard games. Expedition setup is preplaced and subsequent opponents use the shared visible-information policy. Cities & Knights studio fixtures remain hotseat demonstrations. The Actions panel exposes additional validated decisions. Expedition ship moves animate along the submitted route, while authoritative state changes immediately. Unknown tiles use layered cloud sprites. Revealing a tile updates its terrain locally.

Pass `-HexAtmosphere` to preview the optional drifting cloud layer. It uses original translucent sprites, avoids collision and is hidden in globe view. It remains opt-in pending artistic approval. Generate and import its assets with `migration/create_cloud_textures.py` and `Content/Python/import_clouds.py`.

## Inventory and import

- [Registry](migration/registry.json) inventories 257 GLBs, 81 editable Blender sources, 17 procedural families and supporting files. It records source hashes, intended destinations, actual imported mesh and animation paths, import status and known limitations.
- [Import checkpoint](migration/import-report.json) records all 257 imported models. Seven skinned models retain imported animation sequences. The [rigid animation checkpoint](migration/rigid-animation-report.json) adds skinned rigid-part imports for all 18 previously flattened animated models. Original static imports remain available.
- [Scene review](migration/visual-review.json) records observed quality differences. Individual assets still require inspection before being marked visually verified.
- [Mesh rendering checkpoint](migration/mesh-rendering.json) records 291 static meshes switched to conventional rendering and one already disabled for Nanite. This avoids invalid Nanite usage on Interchange material instances. The import pipeline runs `prepare_mesh_rendering.py` after importing.
- Native model packages live in `Content/HexLand/Migrated`. The ground, water and woodland materials and meshes used by the runtime are also included under `Content/Generated`. Other generated demonstration levels remain local.
- The batch pipeline uses Blender to flatten static hierarchies per model or bake skinned models to FBX, then Unreal's importer creates individual packages. It retains source models and does not merge the map into a single mesh. Material fidelity, collision and attachments still need individual review.

To regenerate the rigid animation imports, run Blender on `migration/prepare_rigid_animation.py`, then run Unreal's Python commandlet on `Content/Python/import_rigid_animation.py`. The source meshes retain rigid weights and their animated ancestors are baked to bones. The original material slots are reused. The optional `HEX_IMPORT_IDS` environment variable selects comma-separated asset IDs. The generated FBX intermediates are local and can be rebuilt from the existing GLBs.

```sh
python3 experiments/engine-evaluation/unreal/migration/build_registry.py
python3 experiments/engine-evaluation/unreal/migration/migrate_library.py --fast --skip-imported
cp experiments/engine-evaluation/unreal/Saved/HexLandMigrationReport.json experiments/engine-evaluation/unreal/migration/import-report.json
python3 experiments/engine-evaluation/unreal/migration/apply_report.py
```

Pass `--blender` and `--unreal` to override executable paths. Use `--ids` with comma-separated registry IDs to reimport a subset. Omit `--skip-imported` to refresh existing packages. Headless import avoids rendering and is followed by an interactive visual review. The registry generator resets status until the checkpoint is applied again. License information must be confirmed against each upstream source before redistribution outside this repository.

## Evidence and validation

The [comparison directory](../results/standard-unreal/) contains native and Three.js views for seed 123. The same scenario constructors and initial setup are used on both sides. Cameras approximate the same orientation and framing. The native perspective views use a different projection, so ground-level comparisons are approximate. The capture helper is `capture-standard.py` and accepts `--port`, `--modes` and `--ground`. The Three.js inspection entry is `standard-preview.html` in the evaluation directory.

```sh
node --import tsx --test experiments/engine-evaluation/unreal/standardMaps.test.ts
pnpm exec tsc --noEmit -p experiments/engine-evaluation/tsconfig.json
pnpm typecheck
node experiments/engine-evaluation/unreal/smoke-modes.mjs
```

Tests exercise all catalog selections, concealed-terrain independence, spherical binding and the existence of native mesh and animation packages. Native editor compilation and bridge command smoke tests were also performed.

Seed 123 completed a native automated Classic match in 63 commands with one terrain build using `-HexRuntimeMatchTest`. This is an automated interaction test, and the winning player may be an AI. The bridge smoke test completes a turn in each mode. `-HexShipMotionTest` exercises a native expedition ship move.

The [ship motion recording](../results/standard-unreal/expedition-ship-motion.mp4) and [close-up](../results/standard-unreal/expedition-ship-motion.png) come from the native Land Ho! runtime at seed 123. The recording uses deterministic cinematic frame capture and is unsuitable for measuring performance.

### Native and browser measurements

[Native profile](../results/standard-unreal/native-classic-profile.json) records one run each with and without clouds on an M3 Pro, Metal SM6, 1280 × 800, with a 60 fps cap. The last 300 of 1200 captured frames averaged 18.10 ms without clouds and 18.29 ms with clouds. The GPU counter averaged 17.96 and 18.14 ms respectively. Draw-call counters were unavailable. This is a single-run observation.

[Three.js profile](../results/standard-unreal/three-classic-profile.json) uses visible Chrome on the same GPU, the same initial Classic seed and a 1280 × 800 render target. Camera framing is approximate. Browser RAF intervals and native capped frame times are different measurements and cannot establish a direct speedup. Run `benchmark-standard-three.mjs` with the evaluation Vite server on port 47939. Native captures use `-HexRuntimeCapture -csvCaptureFrames=1200 -csvCompression=0 '-ExecCmds=t.MaxFPS 60'`; summarize with `summarize-runtime-profile.py`.

The comparison directory includes `classic-flyover.mp4`, captured from the native runtime using `-HexRuntimeFlyover -benchmark -deterministic -fps=30 -benchmarkseconds=12 -dumpmovie`. It is a cinematic recording, and its frame rate is not a performance measurement.

To regenerate comparison images, start the bridge and the evaluation Vite server, then run the capture helpers in separate steps.

```sh
pnpm exec vite --config experiments/engine-evaluation/vite.config.mjs --port 47939
node experiments/engine-evaluation/capture-standard-three.mjs
python3 experiments/engine-evaluation/unreal/capture-standard.py --port 47933
python3 experiments/engine-evaluation/unreal/capture-standard.py --port 47933 --ground
```

Set `HEX_CHROME_PATH` if using an installed Chrome instead of Playwright Chromium. Set `HEX_PREVIEW_URL` if the preview server uses a different address.

## Coverage and limitations

| Area | Current coverage |
| --- | --- |
| Standard maps | All five modes and their existing scenario catalog entries generate through the shared engine. Cities & Knights also exposes existing studio fixtures. |
| Geography | Legacy and layered terrain, regional binding, continuous shore ribbons, river meshes, crop and grass placement and native instanced woodland. |
| Structures | Settlements, cities, harbors, metropolises, walls, roads, ships, robber town and boss, and selected scenario objects resolve to native assets. |
| Updates | Authoritative settlement, road, upgrade, ship and turn commands reconcile affected actors. Expedition Enter advances roll, trade/build and movement phases through the engine. Expedition ship and construction commands are accepted by the local bridge. Spatial actions can be selected in Actions, then targeted on the map. Switching maps replaces terrain. |
| Animation | Rigid-part clips and existing skinned clips can play on native components. The robber travels between positions with a run clip and terrain tracing. Precise horse and rider attachment, cargo and construction transitions remain incomplete. |
| Environment | Native lighting, water normals, terrain materials and foliage are present. Cloud motion, audio, wildlife, weather and fine environmental animation need further integration. |
| Visual quality | Coast and ownership treatment are implemented. Production indicators and port labels use simple native HUD text. Water, terrain detail, foliage, object scale and lighting differ from the web renderer. |
| Validation | Native full-match automation completes representative matches in all five modes at seed 123 with one terrain build per match. Import success does not establish per-asset visual fidelity. Collision, all attachments, material correctness, LOD behavior and every native placement remain unverified. |

The [fitted board](../results/standard-unreal/classic-fitted-camera.png) and [globe overview](../results/standard-unreal/globe-seed123.png) are native runtime captures. The globe uses a simplified colored cell mesh. Seamless zoom between globe and regional terrain, matched hardware performance benchmarks, comprehensive expansion playthroughs and full visual parity remain open.

Native inspection is an experimental presentation of existing state. A complete playable Unreal replacement and graphical superiority have not been established.

| Capability | Three.js reference | Unreal status |
| --- | --- | --- |
| Scenario construction | Production shared engine | Functionally equivalent at the bridge for catalog generation |
| Classic actions and turn progression | Production UI | Partial, automated native match finishes |
| Expansion decisions | Production UI | Partial, representative full native automated matches finish; other scenarios and manual play remain unverified |
| Flat and spherical topology | Shared world graph | Shared graph and regional projection; globe is a separate overview |
| Materials and terrain | Production visual reference | Partial; native materials and terrain differ |
| Animation | Production animation | 18 rigid models restored as rigid-skin clips; per-asset visual review remains |
| Environmental effects | Production weather and wildlife | Water and optional clouds, with weather, wildlife and lighting transitions incomplete |
| Performance | Production browser renderer | One hardware sample per native configuration; broader matched benchmarks remain |

### Native HUD feedback

The native HUD now separates the active turn and inventory from map labels. Bridge failures retain the last valid state and display a temporary reason. Placement shortcuts also report when no legal target is nearby. The [native HUD capture](../results/standard-unreal/classic-native-hud-seed123.png) shows the Classic seed 123 setup at 1280 × 800. This is an inspection HUD; full production styling and accessibility remain outstanding.

### Spatial action targeting

The Actions panel groups spatial commands by type. Choose an action, then click a gold destination marker. If several commands share a destination, choose the specific action in the overlay. Cancel target exits without changing the engine state. Non-spatial actions remain in the list.

[Native expedition targeting](../results/standard-unreal/expedition-targeting-seed123.png) was captured at seed 123. The `-HexTargetingTest` runtime test cancels and restarts targeting, selects a destination and confirms the command reconciles without regenerating terrain. Add `-HexTargetingCapture` to capture the markers. This tests the native targeting methods, not a physical mouse or touch device.

### Ocean and production labels

Native production and port labels now have a contrasting backing. The matched
[baseline](../results/standard-unreal/classic-ocean-baseline-seed123.png) and
[ocean study](../results/standard-unreal/classic-ocean-study-seed123.png)
use Classic seed 123, the same strategic camera and 1280 × 800 viewport. The study
reduces the overhead specular hotspot but its soft noise still needs artistic
approval. Use `-HexOceanStudy` to enable it; the existing water remains the
default. Regenerate the native material with
`Content/Python/create_ocean_study.py` using the Unreal Python commandlet.

### Native match and trading validation

The full-match runner drives commands exposed by the normal native UI using the
shared AI policy. The bridge checks that each suggested command is among the
visible choices, and the native client submits it through the usual command
endpoint. The [native report](../results/standard-unreal/full-match-native-seed123.json)
records the final status and terrain build count. This is automated interaction,
not a human playthrough or proof of all scenario rules.

Player trades use a native offer/request panel with partner selection. The
engine validates the offer and resolves AI responses. Cities & Knights uses
commodity-aware offers; Expedition uses its own gold bundle format. The
[trade smoke report](../results/standard-unreal/trade-smoke.json) verifies
valid offers and rejection without state changes for invalid offers in each
mode. The Cities & Knights HUD also shows commodities, development levels,
barbarian position and progress-card count.

With the bridge running and the editor module built:

```sh
HEX_MATCH_REPORT=/tmp/native-matches.json node experiments/engine-evaluation/unreal/run-native-matches.mjs
node experiments/engine-evaluation/unreal/smoke-full-matches.mjs
node experiments/engine-evaluation/unreal/smoke-trades.mjs
```

### Terrain material study

The [baseline](../results/standard-unreal/classic-ground-baseline-seed123.png)
and [study](../results/standard-unreal/classic-ground-study-seed123.png) use the
same Classic seed, camera, lighting and viewport. The study adds world-space
pigment variation, fine grain and a subtle normal from an original packed
texture. Broad patches remain subject to artistic approval. Enable
`-HexGroundStudy` to inspect it; the existing material remains the default.

Regenerate the source texture with
`python3 migration/create_ground_study_texture.py` from the Unreal lab
directory. Run `Content/Python/create_ground_study.py` through the Unreal
Python commandlet with `-AllowCommandletRendering`. Check the log for material
compilation warnings even when the commandlet reports success.

### Terrain continuity and vegetation studies

Legacy native mountain and clay relief now blends to the common surface at
hex boundaries. Structure bases and choice markers sample that same surface.
This changes presentation only. The layered continuous geography path is
unchanged. `nativeTerrain.test.ts` checks shared-edge heights.

`-HexCropStudy` enables a compact, multi-kernel wheat prototype and a
two-sided foliage material. The matched Cities & Knights
[baseline](../results/standard-unreal/citiesKnights-ground-crop-baseline.png)
and [study](../results/standard-unreal/citiesKnights-ground-seam-study.png)
also show the terrain seam correction. `-HexWoodlandStudy` uses the
existing HexLand tree geometry with its authored vertex pigments. Compare
[baseline](../results/standard-unreal/classic-woodland-baseline.png) and
[study](../results/standard-unreal/classic-woodland-study.png).
Both studies remain opt-in pending artistic approval. Rebuild the woodland
FBXs with `prepare_woodland_study.py` in Blender, then run
`Content/Python/import_woodland_study.py` using the Unreal Python commandlet
with `-AllowCommandletRendering`. The generated native assets are checked in.

### Developed-board native profiling

The [profile report](../results/standard-unreal/native-developed-profile.json)
contains native Metal measurements on the M3 Pro at 1280 × 800 with a 60 FPS
cap. Each mode has one run, using the last 300 of 900 CSV frames on a seeded
developed fixture. GPU and frame timings are in milliseconds. Draw calls were
unavailable from this capture. This is not a matched Three.js comparison or
a statistically controlled speedup measurement.

With the bridge running, `node prepare-native-profile.mjs classic standard 40`
creates an isolated profile fixture without replacing the quick save.
`node profile-native.mjs` runs the native captures. The fixture is available
via `-HexProfileFixture`. Native Cities & Knights discard selection now includes
commodities. Wagon ballots expose the deciding player's bids and placement
choices, and progress-card targeting includes all engine-generated attack
choices. The engine still validates every submitted command.

### Cavalry composition and motion

Native horses and riders now share the source rig origin and scale. Inactive
riders stand beside their mounts, with ground height sampled at their own
position. Ownership cloth uses the imported material instance's diffuse
parameter. Animation clips change when the authoritative activation or tier
changes, preserving actors across unrelated updates.

Knight moves follow a visual route on owned roads, with terrain samples along
each segment. A short arrival transition places the dismounted rider beside
the horse. This remains cosmetic and does not affect movement legality.
The [motion bridge smoke test](../results/standard-unreal/knight-motion-smoke.json)
checks the paired paths and clips. Run it with
`pnpm exec tsx experiments/engine-evaluation/unreal/smoke-knight-motion.ts`.
The [sampled native motion](../results/standard-unreal/knight-motion-sampled.mp4)
is encoded from runtime screenshots. It has a low sampling rate and is
intended for pose and placement review. The
[mounted](../results/standard-unreal/citiesKnights-cavalry-study.png) and
[dismounted](../results/standard-unreal/citiesKnights-dismounted-study.png)
frames come from the same run.
To recreate the native capture fixture, run with `HEX_SAVE_KNIGHT_FIXTURE=1`,
then launch with `-HexProfileFixture -HexKnightMotionTest -HexCavalryFocus`.
The test captures sampled frames, which can be encoded with
`encode-knight-motion.swift`. It uses the isolated profile save.

The five-mode [native match report](../results/standard-unreal/full-match-native-seed123.json)
was refreshed after the decision UI changes. Each mode completed seed 123
with one terrain build. This is automated play and does not establish
complete rules or visual parity.

### Terrain-following road paving

Native land roads use a single persistent procedural mesh per connection.
The foundation and staggered beveled stones follow sampled terrain across
the road width. Bridges retain their existing presentation. Roads adjacent to
concealed terrain use the simpler fallback until the terrain is revealed.
Flat and spherical projection share the same section sampler.

The [legacy road](../results/standard-unreal/citiesKnights-paving-before.png)
and [paved road](../results/standard-unreal/citiesKnights-paving-after.png)
captures use the same seed, camera and lighting. Run
`python3 capture-standard.py --modes citiesKnights --scenario standard --profile-fixture --road-focus`
from this directory with the bridge running. Add `--legacy-road` for the
previous rendering. The close-up also exposes remaining mountain and
building material fidelity issues.

### Animated material restoration

A native close-up exposed that the rigid-skin imports had saved Unreal's
WorldGridMaterial in their slots. The source static meshes retained the correct
materials. The repair restored 136 slots across 18 animated assets and a
separate editor process verified all assignments. The importer now writes each
modified material struct back into its array and forces a save.

[Before](../results/standard-unreal/citiesKnights-materials-before.png) and
[after](../results/standard-unreal/citiesKnights-materials-after.png) show
the same seed and camera. The repaired city and windmill recover their
original textures and material slots. Ownership tint now uses the imported
material's color parameter, and mesh changes clear stale overrides.

Run `Content/Python/repair_rigid_materials.py` as a Python commandlet after
importing rigid animations. Repeat with `HEX_MATERIAL_VERIFY=1` in a new
editor process to generate the verification report. Individual visual review
of all repaired assets is still outstanding.

The [material scan](migration/asset-material-scan.json) additionally checks
the selected runtime mesh for each of the 257 registered assets for missing
or default grid material slots. Run
`Content/Python/scan_asset_materials.py` as a Python commandlet to refresh
it after migration changes. This checks assignments, not visual fidelity or
every submesh of a multi-mesh source.

### Native HUD interaction

The Maps button opens the standard-map chooser without requiring F1.
The HUD scales its controls and hit testing together with viewport size.
Production tokens and port labels use centered, rounded markers. Text is
drawn after panel backgrounds to keep it legible.

The [map chooser capture](../results/standard-unreal/citiesKnights-map-menu.png)
shows the native UI. Run `capture-standard.py --modes citiesKnights
--profile-fixture --hud-menu` with the bridge running. The embedded HUD test
exercises map opening, cycling all five modes, scenario selection, closing
and action-panel toggling. It passed at 1280 × 800. Physical touch input and
other viewport sizes remain unverified.
