# Capability inheritance details

This is a documentation-based assessment for the uninstalled editors. It describes engine primitives and expected HexLand adaptation. It does not establish performance, feature parity or runtime compatibility. The production Three.js renderer already supplies much of the custom functionality.

N = native primitive, P = first-party package or plugin, B = basic infrastructure needing adaptation, C = substantial custom work, U = unsuitable for the stated deployment. A slash denotes distinct parts of a capability.

| Capability | Three.js | Godot | Unity | Unreal |
| --- | --- | --- | --- | --- |
| Seeded hex terrain generation | B | B | B | B |
| Terrain sculpting | C | B | N | N |
| Connected geological formations | C | C | C | C |
| Terrain materials | B | N | N | N |
| Procedural vegetation | B | B | B | P |
| Foliage instancing | N | N | N | N |
| Terrain collision | B | N | N | N |
| Navigation meshes | C | N | N | N |
| Pathfinding | B | N | N | N |
| Character controllers | C | N | N | N |
| Skeletal animation and blending | N | N | N | N |
| Vehicle movement | C | B | B | B |
| Physics | B | N | N | N |
| Oceans | C | B | P | P |
| Rivers, lakes and waterfalls | C | B | B | P |
| Reflections | B | N | N | N |
| Global illumination | C | N | N | N |
| Ambient occlusion and shadows | B | N | N | N |
| Atmospheric scattering | C | B | B | N |
| Volumetric clouds | C | B | B | N |
| Rain and snow | B | N | N | N |
| Surface wetness | C | B | B | B |
| Particle systems | B | N | N | N |
| Spatial audio | N | N | N | N |
| Adaptive music | B | B | B | B |
| Cinematic cameras | B | N | P | N |
| Asset import | P | N | N | N |
| Level of detail | N | N | N | N |
| Occlusion culling | B | N | N | N |
| World streaming | C | B | P | N |
| Multithreaded simulation | B | N | N | N |
| GPU computation | B | N | N | N |
| Multiplayer networking | C | N | P | N |
| Profiling and debugging | B | N | N | N |

Native lighting and rendering features vary by renderer and hardware. Godot Compatibility web exports do not inherit Forward+ volumetric fog or native global illumination. Unity HDRP features require native supported hardware and are not a URP web feature. Unreal Lumen, Nanite and virtual shadow maps have hardware and platform requirements. Unreal Water, PCG and editor scripting plugins require configuration. Unity water availability depends on pipeline and version. No marketplace extension was installed or evaluated for licensing.

## Sources for verification

- [Godot renderer feature comparison](https://docs.godotengine.org/en/4.8/tutorials/rendering/renderers.html)
- [Godot web export](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html)
- [Godot navigation](https://docs.godotengine.org/en/stable/tutorials/navigation/index.html)
- [Unity URP](https://docs.unity3d.com/6000.3/Documentation/Manual/urp/urp-introduction.html)
- [Unity Addressables](https://docs.unity3d.com/Packages/com.unity.addressables@latest)
- [Unity browser compatibility](https://docs.unity3d.com/6000.3/Documentation/Manual/webgl-browsercompatibility.html)
- [Unreal rendering paths](https://dev.epicgames.com/documentation/unreal-engine/supported-features-by-rendering-path-for-desktop-with-unreal-engine)
- [Unreal procedural generation](https://dev.epicgames.com/documentation/unreal-engine/procedural-content-generation-overview-for-unreal-engine?lang=en-US)
- [Three.js WebGPU](https://threejs.org/manual/pages/webgpurenderer.html)

## Installation and commercial implications

Godot is the smallest practical next experiment. Its editor and export templates are separately downloadable. The standard templates cover multiple platforms and can be installed only when web export is needed. The MIT license permits commercial use subject to its notice requirements. Review third-party asset licenses independently.

Unity 6.3 LTS provides a supported release line. The release API returned the Apple Silicon editor sizes recorded in the main report. Additional platform modules, caches, packages and build outputs require space. Unity Hub and license activation introduce account requirements. Personal eligibility is subject to Unity's current revenue and funding conditions. Pro pricing and terms can change. Confirm the project's eligibility before activation. Unity canceled its proposed Runtime Fee. Review [current plans](https://unity.com/products?plan=industry) and [license terms](https://unity.com/legal/editor-terms-of-service/software).

Unreal's installation footprint depends on selected platforms, symbols, templates and derived data. Epic's launcher reports the actual selection size. Its standard game license generally charges 5% on qualifying lifetime gross revenue above $1 million per product, subject to exclusions and applicable terms. Qualifying Launch Everywhere products may receive a different rate. Review the [Unreal EULA changes](https://www2.unrealengine.com/news/whats-changing-in-the-unreal-engine-eula-with-5-9) before accepting. Pixel Streaming requires GPU compute, signaling infrastructure and bandwidth. Costs depend on concurrent sessions, region, utilization and provider. No hosting price was measured.

## Suggested authorization sequence

1. Install the official Godot Apple Silicon editor and web templates. Validate native and web rendering first.
2. If a native client remains worthwhile, authorize Unity Hub, Unity license activation and the URP/Web module. Confirm eligibility and accept terms personally.
3. Authorize Epic account/EULA steps and select a minimal Unreal installation only if the native fidelity investigation justifies the storage and operational cost.

No proprietary account, paid subscription or engine license was activated during this evaluation.
