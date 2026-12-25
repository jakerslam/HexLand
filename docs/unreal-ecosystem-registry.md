# Unreal ecosystem capability registry

Status describes HexLand evidence, not upstream popularity. UE 5.9 / Apple Silicon Metal is the target. Compatibility and performance of candidates remain unverified unless stated. Repository activity and SPDX labels were checked through GitHub metadata during this session.

| Capability | Source and terms | Status and decision |
| --- | --- | --- |
| Rendering, materials, shadows, atmosphere | [Unreal](https://www.unrealengine.com/eula) | Integrated native lighting, atmosphere and material graph in the island. Metal feature support varies. Retain engine rendering and profile on target hardware. |
| Geography and PCG | [UE PCG](https://dev.epicgames.com/documentation/en-us/unreal-engine/procedural-content-generation-framework-in-unreal-engine) | Native framework. See showcase implementation for demonstration status. Retain authoritative hex topology separately. |
| Spatial PCG | [PCGEx](https://github.com/PCGEx/PCGExtendedToolkit), MIT | Experimental integration. UE 5.9 Mac build and Lloyd Relax woodland graph verified in an isolated project. |
| Constraint generation | [WaveFunctionCollapse](https://github.com/mxgmn/WaveFunctionCollapse) | Candidate. License requires manual review before reuse. Algorithm reference, not a UE plugin. |
| Terrain | [Infinigen](https://github.com/princeton-vl/infinigen), BSD-3-Clause | Deferred. Offline Blender/Python pipeline; generation and export costs need measurement on Mac. |
| Terrain plugin | [UnrealSandboxTerrain](https://github.com/bw2012/UnrealSandboxTerrain), GPL-3.0 | Rejected for this prototype pending compatibility and license review. |
| Assets | [KayKit Medieval Hexagon](https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0), CC0 | Integrated selected FBX and palette in the island. Cross-platform import demonstrated on UE 5.9 Mac. |
| Asset alternatives | [Kenney](https://kenney.nl/assets), [Quaternius](https://quaternius.com/), [Poly Haven](https://polyhaven.com/license) | Candidates. Check each pack license and style before import. |
| Rigging | [UniRig](https://github.com/VAST-AI-Research/UniRig), MIT code | Deferred. Model weights and GPU dependencies require separate review. No inference validated on Mac. |
| Motion generation | [HY-Motion](https://github.com/Tencent-Hunyuan/HY-Motion-1.0) | Deferred. Review model terms and CUDA requirements before installation. |
| Capture | [FreeMoCap](https://github.com/freemocap/freemocap), AGPL-3.0 | Candidate for offline capture; review distribution obligations. |
| Locomotion | [ALS Refactored](https://github.com/Sixze/ALS-Refactored), MIT | Experimental. UE 5.9 Mac editor and game targets plus isolated runtime terrain-walk capture verified after Control Rig compatibility edits. Scripted movement only; HexLand character retargeting and native input remain unverified. See siege report. |
| Native movement and animation | [UE templates](https://dev.epicgames.com/documentation/en-us/unreal-engine/unreal-engine-templates-reference), [Game Animation Sample](https://dev.epicgames.com/documentation/en-us/unreal-engine/game-animation-sample-project-in-unreal-engine) | CharacterMovement and spring arm demonstrated. Sample content requires Epic terms and local access. |
| RPG frameworks | [ActionRoguelike](https://github.com/tomlooman/ActionRoguelike), [ActionRPGV5](https://github.com/dahlgrenmartin/ActionRPGV5) | Candidates. First repository license needs review, second MIT. No UE 5.9 build verified. |
| Gameplay and navigation | [Lyra](https://dev.epicgames.com/documentation/en-us/unreal-engine/lyra-sample-game-in-unreal-engine), [UE Gameplay Framework](https://dev.epicgames.com/documentation/en-us/unreal-engine/gameplay-framework-in-unreal-engine) | Native framework preferred for small demos. Lyra, GAS, Enhanced Input, StateTree, Behavior Trees and Mass remain candidates for larger needs. Epic sample terms apply. |
| Generated worlds | [HunyuanWorld](https://github.com/Tencent-Hunyuan/HunyuanWorld-1.0), [Voyager](https://github.com/Tencent-Hunyuan/HunyuanWorld-Voyager) | Deferred. Review weights, hardware and output terms separately. Generated views do not establish collision or navigable geometry. |
| Audio and editor automation | [UE documentation](https://dev.epicgames.com/documentation/en-us/unreal-engine/) | Python editor scripting and native spatial audio available. Editor scripting used for island assembly. Audio integration remains a candidate. |

Before adoption check the exact release, license of all bundled assets, UE version, platform build and measured cost. Prefer the smallest working component. Record measured time savings only after a comparable implementation exists.

## Acquisition siege evidence

See [the acquisition siege](studio/ACQUISITION-SIEGE.md) for actual import,
execution, comparison and adoption decisions. Kenney, Quaternius and Poly Haven
are now acquired and imported under the isolated Unreal project. Their visual
approval remains pending. Broken Sky's bounded capture pattern is used by the
optional native capture runner. PCGEx was built on UE 5.9 Mac in an isolated
project; its runtime study is documented in the siege report.

Dec 25: [UE Water Body Actors](https://dev.epicgames.com/documentation/unreal-engine/water-body-actors-in-unreal-engine)
(native spline width/depth and Landscape Brush, engine terms, UE 5.9 docs)
reviewed as reference-only. Native Landscape compatibility and native
water render costs not tested on Mac. Current runtime uses authoritative
procedural triangles, so reuse existing production taper and native shared
heightfield rather than transplant a competing Landscape representation.
[Headwater study evidence](studio/EXPERIMENTS.md#headwater-composition-isolated-successor-dec-25)
records local geometry validation, no plugin acquisition or adoption.
