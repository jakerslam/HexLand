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
```

Tests exercise all catalog selections, concealed-terrain independence, spherical binding and the existence of native mesh and animation packages. Native editor compilation and bridge command smoke tests were also performed.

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
| Updates | Authoritative settlement, road, upgrade, ship and turn commands reconcile affected actors. Expedition Enter advances roll, trade/build and movement phases through the engine. Expedition ship and construction commands are accepted by the local bridge, with native target selection still pending. Switching maps replaces terrain. |
| Animation | Rigid-part clips and existing skinned clips can play on native components. The robber travels between positions with a run clip and terrain tracing. Precise horse and rider attachment, cargo and construction transitions remain incomplete. |
| Environment | Native lighting, water normals, terrain materials and foliage are present. Cloud motion, audio, wildlife, weather and fine environmental animation need further integration. |
| Visual quality | Coast and ownership treatment are implemented. Production indicators and port labels use simple native HUD text. Water, terrain detail, foliage, object scale and lighting differ from the web renderer. |
| Validation | Native Classic automation completed 40 commands with one terrain build at seed 123. Import success does not establish per-asset visual fidelity. Collision, all attachments, material correctness, LOD behavior and every native placement remain unverified. |

The [fitted board](../results/standard-unreal/classic-fitted-camera.png) and [globe overview](../results/standard-unreal/globe-seed123.png) are native runtime captures. The globe uses a simplified colored cell mesh. Seamless zoom between globe and regional terrain, matched hardware performance benchmarks, comprehensive expansion playthroughs and full visual parity remain open.

Native inspection is an experimental presentation of existing state. A complete playable Unreal replacement and graphical superiority have not been established.
