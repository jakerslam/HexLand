# Native Unreal preview

For the runtime client, spherical world studio and current limitations, see [the world foundation guide](../../../docs/world-foundation.md).

Unreal 5.9 runs the isolated HexLand preview on Apple M3 Pro using Metal SM6. The project includes a native character demo, editor automation, a local simulation bridge and a Sequencer flyover. The production Three.js game and Godot experiment remain unchanged.

## Launch

Install UE 5.9, Xcode 26.1.1 and the Xcode Metal Toolchain on macOS. Complete Xcode first launch and license acceptance. Set these paths from the repository root

```sh
UE="/Users/Shared/Epic Games/UE_5.9/Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor"
LAB="$PWD/experiments/engine-evaluation/unreal"
```

The generated assets are local and excluded from Git. To reproduce them, build the editor module first and run the following scripts in order. Blender 5.3.1 was used for the FBX exports.

```sh
"/Users/Shared/Epic Games/UE_5.9/Engine/Build/BatchFiles/Mac/Build.sh" HexLandLabEditor Mac Development -Project="$LAB/HexLandLab.uproject" -WaitMutex -NoUBA
BLENDER="/Applications/Blender.app/Contents/MacOS/Blender"
"$BLENDER" -b -P "$LAB/../blender_prepare.py"
"$BLENDER" -b -P "$LAB/prepare_combined.py"
"$BLENDER" -b -P "$LAB/prepare_terrain.py"
"$BLENDER" -b -P "$LAB/prepare_woodland.py"
for script in create_preview finalize_preview polish_preview add_woodland preview_views create_flyover create_interactive; do
  "$UE" "$LAB/HexLandLab.uproject" -run=pythonscript -script="$LAB/Content/Python/$script.py" -AllowCommandletRendering -unattended -nop4 -stdout || break
done
```

The polish script needs rendering for material compilation. Generated levels are disposable. The preview-view script replaces its own generated camera studies.

```sh
"$UE" "$LAB/HexLandLab.uproject" /Game/Generated/HexLandInteractive -game -windowed -ResX=1280 -ResY=800
```

WASD moves the character, mouse input rotates the view, V cycles strategic, settlement and ground views, and clicking logs the hit actor. The movement smoke test adds `-HexLandMovementTest -stdout` and exits automatically. On this machine it reported 358.59 cm moved, grounded=1 and view=2. The C++ editor module compiled successfully with Apple Clang 17.

## Simulation bridge

Run `bash experiments/engine-evaluation/unreal/run-bridge.sh`. In a second terminal run `node experiments/engine-evaluation/unreal/smoke.mjs`. The editor Python script `Content/Python/verify_simulation.py` also passed against that bridge using the Unreal Python commandlet. It verifies an authoritative upgrade, rejection without state mutation, and reconciliation of the corresponding actor. The helper supports roads and settlements as well. The editor helper is separate from the native runtime integration. The runtime client can submit construction commands through the same local bridge. See the world foundation guide.

## Local editor automation

The project enables Epic's experimental Model Context Protocol and selected editor, Blueprint, automation, PCG and profiling toolsets. The HTTP listener defaults to loopback and the server starts only when explicitly requested.

```sh
"$UE" "$LAB/HexLandLab.uproject" /Game/Generated/HexLandInteractive -ModelContextProtocolStartServer -ModelContextProtocolPort=47935
```

A local MCP initialization, tools/list and list_toolsets call succeeded against 127.0.0.1:47935. The listener was confirmed with lsof. Toolsets include editor, Blueprint and PCG. Use a trusted local client. Review Epic's licensing terms before sending project data to any external service.

## Native evidence

![Strategic preview](../results/unreal/Preview.png)

[Terrain](../results/unreal/Terrain.png) · [Settlement](../results/unreal/Settlement.png) · [Character](../results/unreal/Character.png) · [Golden hour](../results/unreal/GoldenHour.png) · [Flyover](../results/unreal/Flyover.mp4)

The flyover is a native Sequencer render at 960 × 540 and 30 fps. Initial shader warm-up frames were omitted. To reproduce, launch `/Game/Generated/HexLandFlyover` with `-game -windowed -ResX=960 -ResY=540 -ForceRes -benchmark -deterministic -fps=30 -benchmarkseconds=4 -dumpmovie`, then encode the MovieFrame PNGs with `swift "$LAB/encode-flyover.swift" "$LAB/Saved/Screenshots/MacEditor" output.mp4`.

## Native measurement

The M3 Pro, 18 GiB unified memory, macOS 26.5.1 run used Metal SM6 at 1280 × 800, capped at 30 fps. The 300-frame CSV includes startup. The summary uses its last 150 frames. Mean frame time was 33.88 ms, p50 33.40 ms, p95 36.21 ms and p99 41.08 ms. Reported GPU time averaged 24.31 ms. Game thread averaged 2.13 ms. The draw-call counter returned zero and is unavailable for interpretation. The warm editor startup reached engine initialization in roughly 10 seconds. The first shader compilation and material import took several minutes. These are single-run observations, with no matched Three.js comparison.

Run `"$UE" "$LAB/HexLandLab.uproject" /Game/Generated/HexLandPreview -game -windowed -ResX=1280 -ResY=800 -csvCaptureFrames=300 -csvCompression=0 '-ExecCmds=t.MaxFPS 30' -stdout` and summarize the resulting CSV with `python3 "$LAB/summarize-profile.py" capture.csv`. The committed CSV has local identifiers removed.

## Capability status

| Capability | Evidence |
| --- | --- |
| Metal, conventional meshes, materials, directional shadows, sky atmosphere | Rendered in the native screenshots. |
| Terrain and woodland import | Generated from the exported HexLand scene and original woodland meshes. Terrain uses basic native materials and visible hex boundaries. |
| Character Movement and collision | Native movement smoke test passed. Three camera distances compiled and cycled. |
| Sequencer | Native camera flyover rendered and encoded. |
| Lumen GI and reflections, VSM | Configured in the project. Individual effects have not been isolated or verified. |
| Nanite | Import/runtime warnings reported missing material usage flags. No verified Nanite quality or performance result. |
| Water | A native plane and material are visible. Water plugin, buoyancy, rivers and shoreline behavior remain unverified. |
| PCG, Niagara, volumetric clouds, Control Rig, navigation, MetaSounds | Engine toolsets are available. No rendered feature tests in this preview. |
| Runtime terrain | Imported procedural HexLand geometry works. Runtime Landscape generation and dynamic terrain updates remain unverified. |
| Simulation | Editor Python and native runtime construction smoke tests passed. |
| MCP | Local initialization and toolset discovery verified. |

## Distribution and recommendation

Epic describes UE 5.9 web as experimental. Its documented toolchain requires Emscripten 6.0.10, WASM platform support and Python 3 for the packaged launcher. Mac, Windows and Linux editors can build it. WebGPU uses mobile deferred or mobile forward, with Nanite, virtual shadow maps and hardware ray tracing unavailable. Browser minimums include iOS 27 and Chromium 133. No HexLand web build was produced. Keep the existing Three.js browser deployment.

Unreal is a credible native foundation for HexLand. Native import, movement, cameras, editor automation and the authoritative bridge worked on this Mac. Proceed with a bounded native vertical slice, including runtime command integration and material refinement. Full production migration, runtime procedural Landscape, advanced rendering feature validation and native versus browser parity remain open. The preview has visible flat terrain, a finite ocean plane and imperfect mounted-asset placement.

Sources include [Epic's UE 5.9 release notes](https://dev.epicgames.com/documentation/unreal-engine/unreal-engine-5-9-release-notes), [rendering path reference](https://dev.epicgames.com/documentation/unreal-engine/supported-features-by-rendering-path-for-desktop-with-unreal-engine), and [Xcode requirements](https://developer.apple.com/xcode/system-requirements). No marketplace assets were purchased or added.

## Alternate procedural world

A second native level was generated from seed 123 with radius 2 and 19 unique hexes, compared with the default seed 42851 and 37 hexes. [Native variant screenshot](../results/unreal/Variant123.png) shows the imported result. Reproduce after building the default preview and its materials.

```sh
mkdir -p /tmp/hexland-variant
pnpm exec tsx experiments/engine-evaluation/export.ts 2 123 /tmp/hexland-variant/scene.json
export HEX_SCENE_FILE=/tmp/hexland-variant/scene.json
export HEX_SURFACE_OUTPUT=/tmp/hexland-variant/surfaces
"$BLENDER" -b -P "$LAB/prepare_terrain.py"
"$UE" "$LAB/HexLandLab.uproject" -run=pythonscript -script="$LAB/Content/Python/create_variant.py" -unattended -nop4 -stdout
"$UE" "$LAB/HexLandLab.uproject" /Game/Generated/HexLandVariant123 -game
```
