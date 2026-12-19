# Phase II Godot experiment

Godot 4.8 stable was installed from the official Apple Silicon release in `~/Applications/Godot-4.8.app`. The editor archive and template archive were verified against the release SHA-512 sums. Web templates were installed in the user Godot template directory. No Unity or Unreal installation or license acceptance took place.

## Launch

From the repository root, install the existing pnpm dependencies and run

```sh
experiments/engine-evaluation/run-godot.sh
```

Set `GODOT_BIN` to another Godot 4.8 executable if necessary. The launcher starts a local TypeScript bridge on 127.0.0.1:47932. Right-drag orbits, middle-drag pans, and the wheel zooms. Select a tool and click a location to inspect or build. The seed and board size controls generate new scenes. The bridge dispatches commands through the existing engine. It is an in-memory experiment with no saved sessions.

For the browser demonstration, first export the web build

```sh
"$HOME/Applications/Godot-4.8.app/Contents/MacOS/Godot" --headless --editor --path experiments/engine-evaluation/godot --import --quit
"$HOME/Applications/Godot-4.8.app/Contents/MacOS/Godot" --headless --path experiments/engine-evaluation/godot --export-release Web ../web-build/index.html
experiments/engine-evaluation/run-godot.sh --web
```

Open http://127.0.0.1:47932/. Run `node experiments/engine-evaluation/prepare-godot.mjs` before exporting on a fresh checkout. The web build uses Compatibility, single-threaded export and the same local bridge. It is a local development demo and is not deployed publicly.

## Architecture

The bridge generates seeded world snapshots using the existing world graph and terrain sampling. The Godot client uses native meshes, MultiMesh vegetation and crop instances, imported GLBs, AnimationPlayer, procedural sky, shadows, a reflection probe and particles. Forward+ enables SDFGI, SSAO, SSIL and SSR. Compatibility web export omits those effects. The reusable vegetation meshes are exported from HexLand's original woodland models with `node --import tsx experiments/engine-evaluation/export-woodland.ts`. The Godot shaders provide terrain and water materials.

The bridge owns a single authoritative TypeScript state per session. Road, settlement and upgrade commands go through dispatch. The experiment does not implement all game UI, AI turns, persistence or remote multiplayer. It requires the local bridge and is not hardened for public access.

## Tests and evidence

Start the bridge, then run

```sh
node --import tsx --test experiments/engine-evaluation/godot-bridge.test.ts
pnpm exec tsc -p experiments/engine-evaluation/tsconfig.json
```

The bridge test exercises two seeds, four board sizes and a rejected command plus an accepted upgrade. Native screenshots and a [motion capture](results/godot-motion.avi) are in results. Movie Maker capture uses fixed simulation time and is unsuitable for performance measurement.

The native benchmark uses an actual window and reports the adapter and frame times in [godot-native-benchmark.json](results/godot-native-benchmark.json). Enable automated capture by setting `HEXLAND_CAPTURE` to an absolute filename prefix before launching Godot. The run captures day, night and rain and samples ten seconds. Godot frame times include the display cap. The client load time includes the scene request and rebuild.

## Inherited capabilities

Forward+ supplies dynamic GI, screen-space occlusion and indirect light, shadows, reflection probes, tone mapping and environment lighting. Godot supplies mesh import, scene scripting, animation playback, particle systems, navigation and physics primitives, MultiMesh and editor/headless export. HexLand still owns topology, terrain samples, game rules, placement and art direction. The web renderer retains basic shadows, sky and custom materials, with different lighting and no SDFGI, SSIL, SSAO or SSR. See [Godot renderer documentation](https://docs.godotengine.org/en/4.8/tutorials/rendering/renderers.html).

[Terrain3D](https://github.com/TokisanGames/Terrain3D) is a mature open-source GDExtension worth evaluating for future large terrain views. Its editable heightfield workflow and native binaries add integration and web export constraints. The current hex meshes already provide authoritative elevation, so this prototype uses native ArrayMesh instead. No third-party extension or MCP server is required. Godot's CLI, scripts and viewport captures were sufficient for the experiment. Water remains a custom shader, and vegetation placement remains HexLand-specific.

## Remaining work

The native scene uses original assets and native lighting, but lacks the production renderer's full coastline, vegetation detail, weather and construction presentation. The UI demonstrates a limited command bridge. Asset scaling and placement need further visual review. A controlled GPU profiler study, matched visual fidelity and multiple runs are needed for a defensible performance ranking.

Unity 6.3 LTS with URP and the Web module is the next candidate. The official Hub and license activation require account access and acceptance of [Unity editor terms](https://unity.com/legal/editor-terms-of-service/software). Personal eligibility is limited to qualifying finances up to USD 200,000 over twelve months. No installation or account action was taken. See [Unity support](https://unity.com/releases/unity-6/support). Unreal remains a separate native candidate for detailed settlements and RPG scenes. Its Landscape, PCG, animation tooling and rendering features merit a native test, subject to [platform limitations](https://dev.epicgames.com/documentation/unreal-engine/supported-features-by-rendering-path-for-desktop-with-unreal-engine). Pixel Streaming would require GPU hosting. Epic account and license acceptance require approval.

## Hardware comparison

The [browser measurements](results/hardware-browser.json) were collected in visible Chrome at 1280 × 800 on the M3 Pro with the ANGLE Metal renderer. The benchmark rejects software GPU results when interpreting these figures. The production WorldView and portable Three.js scene are both included. Camera framing is approximate and visual fidelity differs. These measurements do not establish a general engine speed ranking.

| Renderer | Frame interval p50 / p95 / p99 | Transferred bytes |
| --- | --- | --- |
| Three.js production | 8.3 / 9.5 / 10.3 ms | 14,138,557 |
| Three.js portable | 8.3 / 9.8 / 10.3 ms | 8,397,100 |
| Godot web | 8.3 / 9.5 / 10.4 ms | 37,117,973 |

The browser sampler measures requestAnimationFrame intervals over 300 frames, which are capped by display refresh. Its startupMs includes an intentional 7-second Three.js or 15-second Godot settling wait and must not be treated as time to interactive. Transfer sizes include development-server resources and are not compressed production bundle estimates. JavaScript heap readings exclude Godot's WebAssembly memory and GPU allocations. See the native benchmark for native draw calls, memory and frame intervals. Reproduce browser measurements with Vite running on port 47931 and the web bridge running on port 47932 using `node experiments/engine-evaluation/hardware-benchmark.mjs`. Set `CHROME_PATH` to a compatible Chrome executable on other hosts.

Comparison images are [production Three.js](results/three-production-hardware.png), [portable Three.js](results/three-portable-hardware.png), [Godot web](results/godot-web-hardware.png) and [native Forward+](results/godot-native-day.png). Native [night](results/godot-native-night.png) and [rain](results/godot-native-rain.png) captures and the [motion recording](results/godot-motion.avi) show additional presentation states.

## Extension evaluation

- [Terrain3D](https://github.com/TokisanGames/Terrain3D) provides a native heightfield editor and terrain rendering. A native extension build would need separate web support validation. The hex world already supplies elevation, and the prototype uses ArrayMesh.
- [Sky3D](https://github.com/TokisanGames/Sky3D) provides day/night sky tooling under MIT. The prototype uses Godot's procedural sky and environment settings. Consider Sky3D for an authored weather workflow.
- [GodotOceanWaves](https://github.com/2Retr0/GodotOceanWaves) provides MIT-licensed FFT ocean rendering. Its compute-based approach needs renderer compatibility and performance validation on web. The prototype uses an inexpensive animated water shader.
- Native MultiMesh provides vegetation batching. Placement remains derived from HexLand world data, so no separate scatter plugin is required for this experiment.

No extension code was incorporated. Review individual bundled asset notices before adopting any extension.

## Agent workflow and licensing

Godot's command-line editor import, headless export, scripted viewport capture and local HTTP bridge allow repeatable automation without a custom editor plugin. The bridge binds to loopback and is intended for trusted local development. Native capture and movie rendering require a graphical session. The web build requires the installed Godot 4.8 web templates.

For Unity, start with the official Hub, an Apple Silicon 6.3 LTS editor, URP and Web support. Confirm current eligibility and accept the applicable terms before activation. Personal's financial threshold is USD 200,000 over the most recent twelve months under the [editor terms](https://unity.com/legal/editor-terms-of-service/software). The editor and module download sizes in the Phase I inventory are estimates from the release API. Account sign-in and license acceptance remain pending.

For Unreal, the native experiment should evaluate Landscape and PCG for regional terrain, Nanite and virtual shadow maps for dense architecture, Lumen for lighting, and Control Rig and Sequencer for individual characters and cinematics. Check [rendering feature support](https://dev.epicgames.com/documentation/unreal-engine/supported-features-by-rendering-path-for-desktop-with-unreal-engine) on the M3 Pro before assuming Windows feature parity. A native multiscale client could share the TypeScript command bridge, with substantial asset import and UI work. [Pixel Streaming](https://dev.epicgames.com/documentation/unreal-engine/overview-of-pixel-streaming-in-unreal-engine) would require GPU hosting. The [5.9 EULA update](https://www.unrealengine.com/news/whats-changing-in-the-unreal-engine-eula-with-5-9) and Epic's installation terms require owner review before installation or acceptance. No paid service was started.
