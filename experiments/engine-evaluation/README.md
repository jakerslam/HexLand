# HexLand engine evaluation

[Unreal native preview, automation and results](unreal/README-preview.md) are now available.

**Phase II is implemented.** See the [Godot launch guide and results](phase-ii.md). The Phase I notes below describe the earlier evaluation state.

This is an isolated experiment. Production gameplay, saves, rendering and deployment remain unchanged.

## Decision

Keep the production Three.js renderer. The current evidence supports continued incremental renderer work and a targeted WebGPU investigation. Godot is the next practical native and web experiment once installation is authorized. Unity is a credible native/URP candidate if its distribution and licensing tradeoffs are acceptable. Unreal is a candidate for a separate native high-fidelity client, with substantial deployment and integration costs.

This is a provisional decision. No native engine was installed or benchmarked. The browser WebGPU selection fell back to WebGL on the test machine. There is no measured evidence yet that another engine improves HexLand's graphics or performance.

## Installation options

Host at inspection time was an Apple M3 Pro, 18 GiB unified memory, arm64 macOS 26.5.1. Approximately 81 GiB was available after cache cleanup. Blender 5.3.1 was already installed. Godot, Unity and Unreal were absent.

| Candidate | Installation option | Cost and constraints |
| --- | --- | --- |
| Godot 4.8 stable | Official Apple Silicon editor archive, about 63 MiB download. Standard export templates about 1.26 GiB download for all platforms. Install only the editor for native testing, add web templates for browser testing. | MIT engine, preserve required notices. No account required. Lowest friction. |
| Unity 6.3 LTS | Unity Hub with Apple Silicon editor, or official Hub CLI. Release API lists 6000.3.31f1 with approximately 4.53 GiB editor download and 8.59 GiB installed. Web module approximately 1.50 GiB download. Allow extra space for imports, caches and builds. | Unity account and license activation required. Personal eligibility depends on current terms and financial thresholds. Review terms before accepting. URP is the proposed starting pipeline. |
| Unreal 5.9 | Epic Games Launcher, select the current compatible macOS editor and deselect optional target platforms. Launcher displays required disk space before install. No reliable exact local download size was available. Reserve substantial additional space for project builds and derived data. | Epic account and EULA required. Standard game royalties and exceptions depend on terms. No purchase or license acceptance authorized. Native rendering is the practical first test. |

Official references

- [Godot macOS downloads](https://godotengine.org/download/macos/), [4.8 release artifacts](https://github.com/godotengine/godot-builds/releases/tag/4.8-stable), [requirements](https://docs.godotengine.org/en/4.8/about/system_requirements.html), [license](https://docs.godotengine.org/en/stable/about/complying_with_licenses.html)
- [Unity installation](https://docs.unity3d.com/6000.1/Documentation/Manual/GettingStartedInstallingUnity.html), [release API](https://services.api.unity.com/unity/editor/release/v1/releases?version=6000.3&limit=1), [support lifecycle](https://unity.com/releases/unity-6/support), [plans](https://unity.com/products?plan=industry), [editor terms](https://unity.com/legal/editor-terms-of-service/software)
- [Unreal installation](https://dev.epicgames.com/documentation/unreal-engine/install-unreal-engine?lang=en-US), [Unreal EULA changes](https://www2.unrealengine.com/news/whats-changing-in-the-unreal-engine-eula-with-5-9), [Pixel Streaming](https://dev.epicgames.com/documentation/unreal-engine/overview-of-pixel-streaming-in-unreal-engine)

No engine installation, account sign-in, license acceptance or paid service was performed. Recommended next authorization is Godot editor and web templates. Unity and Unreal require separate approval of account and license steps and installation sizes.

## Reproduce

From the repository root, with the existing pnpm dependencies installed

```sh
node --import tsx experiments/engine-evaluation/export.ts
node experiments/engine-evaluation/prepare.mjs
pnpm exec vite --config experiments/engine-evaluation/vite.config.mjs
```

Open the URL printed by Vite. The production option uses the actual WorldView with a deterministic synthetic developed board. The portable options use a separate simplified Three.js renderer and shared scene export. Drag to orbit and scroll to zoom in the portable view. Select board size, lighting and weather in the toolbar. The production camera remains controlled by WorldView. Its interaction selector dispatches validated road, settlement and upgrade commands against the synthetic board. Portable views currently support camera and environment controls only.

For browser evidence, with Vite running

```sh
node experiments/engine-evaluation/benchmark.mjs
```

Set HEX_BENCH_URL or CHROMIUM_PATH if needed. Playwright Chromium must already be installed. The script writes screenshots and results/browser-results.json. This is a short smoke benchmark, not a controlled GPU performance study.

To prepare Godot inputs, open godot/project.godot with Godot 4.8 after running prepare.mjs. The project reads the generated GLBs and scene JSON. This adapter has not been run in Godot.

To generate disposable FBX inputs for the other editors

```sh
"/Applications/Blender.app/Contents/MacOS/Blender" --background --factory-startup --python-exit-code 1 --python experiments/engine-evaluation/blender_prepare.py
```

For Unity, copy generated-fbx into unity/Assets/Generated, open the unity project with the specified editor version, then use HexLand → Build benchmark scene. For Unreal, open unreal/HexLandLab.uproject with Python Editor Script Plugin enabled and run unreal/Content/Python/build_benchmark.py from the editor. These editor adapters are unverified and may require import or coordinate corrections. They do not yet implement equivalent interactive scenes or performance instrumentation.

## Architecture and portability

| Existing capability | Transfer approach |
| --- | --- |
| world | Reuse seeded axial topology and elevation as TypeScript snapshots. Native clients need coordinate conversion and mesh generation. |
| engine and content | Keep the single authoritative command dispatcher and versioned rules. Connect via snapshots, commands and events if a native client is pursued. Avoid duplicating rules. |
| AI | Reuse the TypeScript decision layer with the authoritative simulation. |
| Saves and replay | Preserve current serializable state and command history. Client adapters must retain stable IDs and deterministic ordering. |
| Blender and GLB | Reuse source art. Three and Godot support glTF. FBX conversion was exercised in Blender for Unity and Unreal inputs. Material, animation and scale fidelity still require editor validation. |
| Renderer | Three-specific shaders, ocean, foliage, weather, picking and reconciliation need adapters or replacement in native engines. |
| Web UI and hosting | Existing browser UI, local storage, authentication and deployment do not transfer automatically to native clients. |
| Tooling | TypeScript tests, simulator and Blender scripts remain useful. Each native editor needs import and build automation. |

The [asset inventory](results/asset-inventory.json) lists 257 runtime GLBs and 81 Blender sources, including mesh, material, skin and animation metadata for GLBs. Regenerate it with `node experiments/engine-evaluation/inventory.mjs` from the repository root.

The scene export contains hexes, sampled surfaces, river strips, roads, structures and asset references with transforms. It uses X/Y ground and Z up. The default scene has 37 hexes and seed 42851. Board sizes 19, 37, 61 and 217 can be generated. Placement is a presentation fixture rather than a valid saved match. The scene includes a harbor, ship, farmer, horse, rider, wagon and fish. The portable view uses simplified tree geometry and lighting and has limited motion. Full ownership tint, animation clips, collision, complete vegetation, audio, water shaders and construction effects remain to be ported.

## Evidence and limitations

![Production](results/production.png)
![Portable WebGL](results/webgl.png)
![WebGPU selection with WebGL fallback](results/webgpu.png)

The production screenshot is from the actual renderer. The portable views use less detailed materials and effects. They are useful for checking scene transfer, not for ranking artistic quality.

The saved browser run used a 1280 × 800 headless Chromium viewport on the host above. Production reported initialization 3851 ms, p95 24328 ms, 607 draw calls and 1.87M triangles. Portable WebGL reported initialization 127 ms, p50 71 ms, p95 815 ms and 212 calls. The WebGPU selection used WebGL fallback and reported p50 109 ms and p95 119 ms. The production sample had very few frames and the tail timings are unstable. Production startup and frame sampling include different work and the views have different fidelity. These values are not a speedup comparison. The production sample contains severe stalls. Chromium used SwiftShader software rendering in the observed run. GPU utilization was not measured. No physical mobile, native GPU, memory or sustained-session benchmark was measured.

[Portable motion recording](results/portable-motion.webm) shows camera movement and a lighting change. It is a software-rendered browser capture.

Run the fixture and adapter checks with

```sh
pnpm exec tsc -p experiments/engine-evaluation/tsconfig.json
node --import tsx --test experiments/engine-evaluation/fixture.test.ts
```

Results are in results/browser-results.json. Frame timings are browser observations. Draw and triangle counters may differ between renderer implementations. Repeat with matched quality, warmed caches, multiple runs and hardware GPU profiling before making performance decisions.

See the [detailed capability matrix](capabilities.md) for individual features and installation considerations.

## Capability inheritance

The following is a research assessment. Native means a built-in primitive, package means first-party add-on, basic means substantial HexLand-specific adaptation, custom means major implementation. Availability does not guarantee suitability. Native editor features have not been exercised here.

| Capability | Three.js | Godot | Unity | Unreal |
| --- | --- | --- | --- | --- |
| Terrain generation, sculpting, geology | Custom | Basic mesh tools, custom geology | Native Terrain, custom geology | Native Landscape and PCG, runtime geology needs custom work |
| Terrain materials, vegetation, instancing | Basic geometry and shaders | Native MultiMesh and shaders | Native instancing and terrain tools | Native foliage and PCG |
| Collision, physics, navigation | Basic raycasting, custom physics/navigation | Native physics and navigation | Native physics and navigation | Native physics and navigation |
| Character controllers, skeletal animation, blending | Basic animation mixer | Native animation and character bodies | Native Animator and controllers | Native animation blueprints and character framework |
| Vehicle movement | Custom | Basic vehicle physics, custom carts | Basic wheel physics, custom carts | Basic vehicle framework, custom carts |
| Oceans, rivers, lakes, waterfalls | Custom shaders | Basic meshes and shaders, extensions require review | First-party water options depend on pipeline, custom URP work | Water plugin and materials, custom river integration |
| Reflections, illumination, AO, shadows | Basic lighting and shadow maps | Native renderers, effects vary by backend | URP lighting and effects, HDRP native-only features | Lumen and virtual shadows on supported hardware |
| Atmosphere, clouds, rain, snow, wetness | Custom | Basic particles and environment | Basic particles and shader authoring | Sky Atmosphere, clouds and Niagara, custom weather coordination |
| Spatial audio, adaptive music | Basic audio, custom mixing logic | Native audio buses and spatial sound | Native audio and mixer | Native audio and MetaSounds |
| Cinematic cameras | Basic camera controls | Native animation and camera primitives | Cinemachine package | Sequencer and camera tools |
| Import, LOD, culling | Basic loaders, custom asset pipeline | Native glTF and visibility ranges | Native import and LOD | Native import and LOD |
| Streaming | Custom | Basic scene loading | Addressables package and scene loading | World Partition, primarily authored worlds |
| Multithreading, GPU compute | Basic Web Workers/WebGPU capabilities | Native threads and compute on supported renderers | Native jobs and compute, web restrictions | Native tasks and compute |
| Networking | Custom | Native networking primitives | First-party networking packages | Native replication |
| Profiling and debugging | Browser tools | Native profiler and CLI | Native profiler and editor scripting | Unreal Insights and editor tooling |

References include [Three WebGPU](https://threejs.org/manual/pages/webgpurenderer.html), [Godot renderers](https://docs.godotengine.org/en/4.8/tutorials/rendering/renderers.html), [MultiMesh](https://docs.godotengine.org/en/4.8/tutorials/performance/using_multimesh.html), [Unity Web browser compatibility](https://docs.unity3d.com/6000.3/Documentation/Manual/webgl-browsercompatibility.html), [Unreal PCG](https://dev.epicgames.com/documentation/unreal-engine/procedural-content-generation-overview-for-unreal-engine?lang=en-US) and [Unreal desktop rendering](https://dev.epicgames.com/documentation/unreal-engine/supported-features-by-rendering-path-for-desktop-with-unreal-engine).

## Distribution and migration

Three.js runs directly in browsers and uses MIT licensing. WebGPU requires supported devices and browsers, and existing GLSL shaders need review or porting to TSL. WebGL fallback is useful but does not establish WebGPU performance. Retain WebGL until real-device tests pass.

Godot uses the Compatibility renderer for web exports. Forward+ native features do not automatically transfer to the browser. Web threading may require cross-origin isolation. Its native scene and scripting model makes a small prototype relatively accessible.

Unity URP is the candidate for a browser and native comparison. HDRP is unsuitable as a common web pipeline. Check the current browser support matrix and WebGPU maturity for the exact editor release. Native builds introduce installation friction. Addressables and editor tooling can reduce asset management work.

Unreal's native rendering, animation and procedural tooling offer substantial capabilities. Browser access through Pixel Streaming requires GPU hosts, encoding, signaling and bandwidth per session. It adds latency and operating cost. It is unsuitable as a drop-in replacement for a static browser deployment.

Migration effort is qualitative. Three WebGPU has medium shader and testing work. Godot and Unity have high renderer and UI integration work. Unreal has very high integration and distribution work. All native options retain custom hex geography, rules, AI, procedural generation and simulation integration. Maintaining two clients adds ongoing parity and release testing.

## Decision framework

Weights from the evaluation brief are graphical quality 20%, inherited capabilities 20%, agent efficiency 15%, performance 15%, multiscale suitability 10%, distribution 10%, migration and portability 5%, and licensing and maintenance 5%. No numerical total is justified yet. Native quality and performance remain untested. Browser access and preservation of deterministic rules are hard constraints for replacing the current client.

## Development workflow and next validation

The TypeScript exporter and Blender conversion ran headlessly. Browser screenshot capture and metrics export are automated. Godot has a scriptable scene and CLI workflow. Unity and Unreal offer editor scripting and command-line automation, with installation and import steps still unverified here. Binary editor scenes require care in version control. No matched agent task timing study has been completed.

Next, authorize and run Godot, validate import scale and material fidelity, implement equivalent interactive commands through a narrow simulation adapter, and compare native and web builds. Then evaluate Unity and Unreal only after reviewing their license and installation requirements. Add matched camera captures, motion recordings, representative board sizes, GPU timings, memory and long-session measurements. Test a WebGPU-capable physical browser before deciding whether TSL shader conversion is worthwhile.

## Status

- Completed and verified — deterministic scene export, production and portable browser smoke captures, Blender FBX conversion.
- Implemented but partially verified — simplified portable WebGL renderer and WebGPU fallback.
- Partially implemented — Godot, Unity and Unreal adapters, untested in their editors.
- Blocked on authorization — installing alternate engines and accepting proprietary terms.
- Not started — equivalent native benchmarks, full interactive command bridge, matched artistic review, native recordings, measured agent task comparison and production migration.

## Current direction

The [Phase III wrap-up](phase-iii.md) records the latest Godot experiments. The [engine decision](engine-decision.md) recommends the next targeted Unreal evaluation and documents its authorization and validation gates.
