# Engine selection and capability acquisition

## Recommendation

Evaluate Unreal 5.9 next for the high-fidelity native client. Keep Three.js and the TypeScript engine in production. The decision to migrate remains open until the editor runs on this Mac, the asset import and runtime bridge are exercised, and distribution is agreed. Godot remains a working alternative. No production engine was changed.

## Evidence

- [Manor Lords developer interview](https://www.unrealengine.com/developer-interviews/solo-dev-makes-sophisticated-sim-manor-lords-using-unreal-engine) shows a close strategic and settlement reference built with Unreal and considerable bespoke game development. The [developer FAQ](https://steamcommunity.com/app/1363080/discussions/0/3882725333006070551/) identifies UE4 for the original release.
- [Electric Dreams](https://www.unrealengine.com/electric-dreams-environment?lang=en-US) demonstrates PCG, materials and Quixel art. Its assets and authored graphs contribute substantially to the result. The original sample recommends an RTX 2080 with 8 GB VRAM.
- [Time Ghost](https://unity.com/demos/time-ghost) uses Unity HDRP, lighting, VFX Graph and Shader Graph. [Against the Storm](https://www.mobygames.com/game/194368/against-the-storm/releases/) is a Unity strategy reference, and [Unity's 2022 showcase](https://unity.com/blog/games/made-with-unity-2022-in-review) also includes Dorfromantik. Neither proves Unity can run HexLand's simulation unchanged.
- [DOGWALK](https://godotengine.org/article/godot-showcase-dogwalk/) uses scanned papercraft in Godot. [Cassette Beasts](https://godotengine.org/showcase/cassette-beasts/) demonstrates an RPG. [Terrain3D](https://github.com/TokisanGames/Terrain3D) adds a separately maintained terrain extension.
- [Tiny Glade](https://pouncelight.games/tiny-glade/info/) uses Rust, selected Bevy components and a custom renderer. The [developer interview](https://80.lv/articles/exclusive-tiny-glade-developers-discuss-bevy-proceduralism-publishers-cozy-games) explains the custom procedural rendering. [Foundation](https://polymorph.games/presskit/) uses Polymorph's Hurricane engine.
- [The Settlers](https://www.youtube.com/watch?v=klnzzA3fNeM) uses Ubisoft Snowdrop. [Anno's developer](https://www.anno-union.com/devblog-the-anno-engine/) describes its own Anno engine. [Supercell](https://supercell.com/en/news/game-engine-called-titan/) identifies Titan for Clash of Clans. [Age of Empires IV](https://forums.ageofempires.com/t/aoe-iv-uses-essence-engine-5/32566) uses Essence. [Total War](https://www.moddb.com/engines/warscape) is associated with Warscape, with version-specific changes. These references show the importance of specialized tooling and art.
- No comparable independent M3 Pro benchmark across these products was found. Their marketing footage provides artistic evidence, not performance measurements on our hardware.

## Capabilities to inherit

| Unreal system | HexLand use | Remaining work |
| --- | --- | --- |
| Landscape, PCG | Terrain editing, biome scatter and runtime generation | Preserve hex topology and test runtime mesh generation, collision and determinism. Landscape authoring is not a runtime editing API. |
| Nanite, Lumen, virtual shadows | Detailed geometry and dynamic lighting | Validate actual Metal support and cost at strategic scale. Keep fallback materials and conventional meshes. |
| Water, Sky Atmosphere, Niagara | Water, atmosphere, weather and effects | Adapt shoreline geometry, wind and weather state. Test material and GPU costs. |
| Animation Blueprints, Control Rig, Motion Warping | Character animation and transitions | Retarget rigs and preserve attachments. |
| Navigation, Character Movement, Chaos | Local navigation, movement and collision | Keep legal game movement in TypeScript. Dynamic navigation needs configuration and profiling. |
| MetaSounds, Sequencer | Spatial audio and cinematic capture | Author sound and camera cues. |
| World Partition, HLOD | Stream authored regions and distant representations | Runtime-generated worlds need their own lifecycle and persistence. |
| Interchange, Unreal Insights, Python, commandlets, MCP | Asset import, profiling and editor automation | Validate imports, build tools and automation in the installed editor. Python is editor-only. MCP is experimental and should remain local. |

Sources include [PCG runtime](https://dev.epicgames.com/documentation/unreal-engine/procedural-content-generation-overview-for-unreal-engine), [runtime terrain example](https://dev.epicgames.com/community/learning/tutorials/MW6p/unreal-engine-infinite-landscape-runtime-terrain-generation), [navigation](https://dev.epicgames.com/documentation/en-us/unreal-engine/world-partitioned-navigation-mesh), [Interchange](https://dev.epicgames.com/documentation/unreal-engine/importing-assets-using-interchange-in-unreal-engine), [Python](https://dev.epicgames.com/documentation/en-us/unreal-engine/scripting-the-unreal-editor-using-python) and [Unreal MCP](https://dev.epicgames.com/documentation/unreal-engine/unreal-mcp-in-unreal-editor).

## Host and installation

The local host reports Apple M3 Pro, 14 GPU cores, Metal 4, 18 GiB unified memory, macOS 26.5.1 and about 77 GiB free at inspection. Only Command Line Tools are selected. Full Xcode is required for native C++ work. [UE 5.9 requirements](https://dev.epicgames.com/documentation/unreal-engine/unreal-engine-5-9-release-notes) recommend Xcode 26.1.1 and list Xcode 16 minimum for non-Mac-App-Store builds. Install size depends on selected platforms and symbols. Confirm the launcher estimate and leave additional room for shader caches, derived data and builds before installing.

Epic documents [desktop rendering paths](https://dev.epicgames.com/documentation/unreal-engine/supported-features-by-rendering-path-for-desktop-with-unreal-engine) with software Lumen, and Nanite and virtual shadow maps on the supported deferred path. Apple Silicon Nanite support was introduced as beta in [5.3](https://dev.epicgames.com/documentation/en-us/unreal-engine/unreal-engine-5.3-release-notes?application_version=5.3). Hardware ray tracing has platform-specific restrictions and experimental Mac support. The M3's hardware capability does not guarantee all Unreal paths work. Memory is a significant constraint relative to [Epic's 32 GB Windows recommendation](https://dev.epicgames.com/documentation/unreal-engine/hardware-and-software-specifications-for-unreal-engine). Native editor performance is unmeasured.

Install the Epic Games Launcher, sign in, review the EULA and select UE 5.9 with only required target platforms. No account, license acceptance or install was performed. [Epic licensing](https://www.unrealengine.com/license?lang=en-US) lists a standard 5% royalty on applicable lifetime product gross revenue above US$1 million, subject to exclusions and reporting obligations. [5.9 EULA changes](https://www.unrealengine.com/news/whats-changing-in-the-unreal-engine-eula-with-5-9) describe eligible 3.5% releases and seat terms. Review the [EULA](https://www.unrealengine.com/eula/unreal) before accepting. Check each Fab asset's license and redistribution restrictions separately.

## Distribution and alternatives

Keep the browser client on Three.js while exploring a native Unreal client. This preserves instant web access and creates a client maintenance cost. The simulation protocol and save format should remain shared. Full native migration would sacrifice the current easy browser distribution. [UE 5.9 web export](https://dev.epicgames.com/documentation/unreal-engine/packaging-your-project-for-webassembly?lang=en-US) is experimental, code-project based, and currently documents Windows as the build host. It targets WebGPU mobile rendering tiers. It does not establish a workable Mac build or desktop-quality browser rendering. Pixel Streaming requires hosted GPU capacity and ongoing operating costs.

Unity offers a mature native and web workflow with URP, HDRP and editor scripting. HDRP's cinematic feature set does not transfer wholesale to web. [Unity pricing](https://unity.com/products) describes Personal eligibility and paid plans. Godot is MIT and already runs here with native Forward+ and Compatibility web exports. Its prototype required substantial terrain adaptation and does not establish superiority over Three.js. Retain it as the fallback.

## Targeted experiment

The local [bridge](unreal/bridge.ts) uses the existing engine and fixture. The [smoke test](unreal/smoke.mjs) verified a legal upgrade from level 1 to 2 and rejected an invalid node. [Results](results/unreal-bridge-smoke.json) cover the TypeScript side only. The [editor probe](unreal/Content/Python/probe.py) is prepared to reflect the same command in the editor. Its APIs, scene import and visual output remain unverified until Unreal is installed.

From the repository root run `experiments/engine-evaluation/unreal/run-bridge.sh`, then in another terminal run `node experiments/engine-evaluation/unreal/smoke.mjs`. After installation, prepare FBX inputs with the existing Blender script, open the Unreal lab project, run `build_benchmark.py` and then `probe.py` in the editor. The benchmark script spawns actors in the current level. Use a disposable level. The probe creates a new city actor at the returned position. Editor Python provides no runtime transport. A packaged client will need a narrow asynchronous C++ or Blueprint HTTP adapter and reconciliation.

## Next decision gate

Verify editor startup and memory, glTF or FBX material and animation import, the seeded scene, and editor automation. Then test one runtime PCG scatter and one authoritative construction response at strategic and ground cameras. Measure shader compilation, frame time and iteration time on the Mac. Stop if memory, distribution or workflow constraints outweigh the inherited capability. No Unreal screenshots or performance results exist yet.
