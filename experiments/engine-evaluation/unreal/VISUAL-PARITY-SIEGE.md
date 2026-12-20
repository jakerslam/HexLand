# Visual parity review

The seed 123 [web reference](../results/standard-unreal/three-citiesKnights-developed-comparison.png)
and [native orthographic baseline](../results/standard-unreal/citiesKnights-orthographic-comparison.png)
use the developed Cities & Knights fixture. Framing is approximate and the
native view lacks some web atmosphere. The [native ground view](../results/standard-unreal/citiesKnights-ground-parity-release.png)
also exposes defects hidden at strategic scale. These are engineering
observations pending human art review.

## Ranked visual discrepancies

Impact and cost are estimates. Changes marked pending require rendered review.

| Rank | Difference and cause | Web source | Native correction | Impact / cost |
| --- | --- | --- | --- | --- |
| 1 | Rounded gray mountains lack sharp ridges. Uniform height sampling loses the authored faces. | mountainModels.ts | Restore production triangles and normals | High / more initial geometry |
| 2 | Mountain surfaces lack strata and varied pigmentation. Native used smoothed vertex samples. | mountainFaceColor | Restore face pigments and enclosure shading | High / modest vertex data |
| 3 | Mountain edges can expose gaps around the inset mesh. | MountainTile.ts | Add an outer apron to meet the tile boundary | High / small geometry |
| 4 | Forest canopy looks sparse and pale. Imported tree shape and lighting differ. | forest/ | Compare shared placement and foliage materials | High / review pending |
| 5 | Ground-view trunks are visibly faceted. Grove study retains angular edges. | forest/ | Refine normals and bark on the grove source | High / low |
| 6 | Crop rows look like uniform combs. Native prototypes repeat rigidly. | farmland/ | Recover production placement and variation | High / instance review |
| 7 | Pasture reads as bare pale ground. Grass detail and material differ. | pasture/ | Match source scatter and grass texture | High / instancing |
| 8 | Water looks like a flat turquoise plane. Native default lacks the web wave field. | water/oceanSurface.ts | Compare coastal study and original wave parameters | High / shader cost |
| 9 | Shallows have a narrow uniform band. Native depth response differs. | water/oceanSurface.ts | Use shared coast distance and web color blend | High / cached grid |
| 10 | Coastline foam is too even. Native ribbon approximates the shore. | water/coastalDetails.ts | Match width and restrained foam response | Medium / low |
| 11 | Native ground is brighter and flatter. Original texture influence is missing. | materialRegistry.ts | Rasterize original SVGs and apply registry influence | High / texture samples |
| 12 | Clay lacks exposed rock detail. Native height mesh omits some decoration. | clay/ | Port seeded clay detail | Medium / instance cost |
| 13 | Hex transitions look hard. Native tile shading is isolated. | transitions/ | Preserve shared boundary samples and blend | High / geometry |
| 14 | Forest floor has weak leaf litter. Native surface uses generic noise. | materialRegistry.ts | Apply soil texture to forest pigment | Medium / low |
| 15 | Mountain foothills lack small pines. Native placement needs shared sites. | mountainPines.ts | Verify and port foothill instances | Medium / instancing |
| 16 | Buildings look brighter than web ownership roofs. Exposure and tint differ. | architecture/ | Compare imported factors and exposure before changing tint | Medium / low |
| 17 | Buildings lack some close-up material variation. Imported PBR factors alone do not ensure equivalent lighting. | materialRegistry.ts | Review texture sampling and roughness in engine | Medium / shader review |
| 18 | Water reflections obscure the island in some views. Native specular response differs. | water/oceanSurface.ts | Tune roughness and Fresnel by view | Medium / shader cost |
| 19 | Clouds and shadows differ in density and timing. Native effects are optional. | atmosphere/ | Match seeded weather and wind | Medium / transparency |
| 20 | Ground shadows and contact differ. Lumen and web contact decals use different models. | lighting/contactShadows.ts | Compare contact shading at ground scale | Medium / GPU cost |
| 21 | Production labels overlap some geometry. Native projection and label sizing differ. | renderer/index.tsx | Review screen-space placement | Medium / low |

The [PBR audit](migration/audit_pbr_roundtrip.py) checks source-to-prepared
GLB factors for 250 assets. Seven skeletal assets use a different path.
Matching source factors does not establish matching Unreal shader output.

## Integrated changes

The native default now uses the production mountain triangle and pigment
generator for legacy mountains, including its normals and a boundary apron.
Clay uses the shared surface color function, and clay rubble and mountain scree
use the shared seeded compositions. Forest positions use the production
vegetation lattice at full density. Grove meshes retain source pigments and authored normals with
a native exposure correction. Instance widths use the shared canopy radius
and heights use the shared height. The original full-detail and distance
meshes are imported as LOD 0 and LOD 1.

To regenerate, run `node --import tsx experiments/engine-evaluation/export-woodland-parity.ts`,
then run `prepare_woodland_parity.py` in Blender. Run
`Content/Python/import_woodland_parity.py` in the full Unreal Editor with
`-ExecutePythonScript`. The editor subsystem is unavailable in a Python
commandlet. The import asserts that each mesh has two LODs. Crop and pasture positions use the production
compositions, with deterministic spatial thinning of pasture. Two-sided
foliage replaces opposing triangles that previously cancelled normals.

Ground materials use rasterized versions of the original SVG textures with
biome-specific influence and roughness. Water uses the shared coastline and
shallow/deep colors, with a finer moving native normal field. This remains an
approximation of the web shader. It does not yet reproduce the web wavelet
envelopes, reflections, foam animation or hex grid.

## Study decisions

| Study | Decision | Evidence and limitation |
| --- | --- | --- |
| Mountain | Superior source geometry integrated for legacy tiles | [Strategic capture](../results/standard-unreal/citiesKnights-parity-release.png); continuous geology retains its existing surface. |
| Grove / woodland | Grove integrated with source pigments | [Strategic capture](../results/standard-unreal/citiesKnights-parity-release.png); ground-level trunk quality remains under review. |
| Crop | Two-sided normal handling integrated | [Strategic capture](../results/standard-unreal/citiesKnights-parity-release.png); source distant wheat still appears too regimented. |
| Coastal water | Integrated as default | [Strategic capture](../results/standard-unreal/citiesKnights-parity-release.png); fine normal movement remains less faithful than web wavelets. |
| Ocean study | Inferior to the coastal treatment for strategic use | Retained for comparison with `-HexOceanStudy`. |
| Ground study | Incomplete | Original texture-based biome materials now serve the default path. |
| Strategic lighting | Promising, still opt-in | Disabling Lumen changes lighting globally. Scale-aware switching and visual review remain open. |
| Cached sky | Promising, still opt-in | Needs review across day/night changes before promotion. |

The legacy water and woodland paths remain available for comparison with
`-HexLegacyWater` and `-HexLegacyWoodland`. The source material audit checks
250 prepared assets and found no changed PBR signatures. It does not verify
Unreal shading, the seven skeletal assets, texture contents, or animation.

The strategic captures use a 1280 × 800 native viewport, seed 123, and the
saved developed Cities & Knights fixture. The web reference has the same
fixture hash. Camera framing is approximate, and the native capture has
atmosphere disabled. The Classic capture is a new standard map and is not a
matched developed fixture. Ground captures are inspection views. These are
engineering observations, with human artistic approval outstanding.

## Runtime validation and preference

The [native profile](../results/standard-unreal/native-parity-profile.json)
records one trial per projection on an Apple M3 Pro, Metal, 1280 × 800,
60 FPS cap. Perspective averaged 20.61 ms (p50 20.55, p95 21.83,
p99 22.31). Orthographic averaged 28.73 ms (p50 28.56, p95 30.26,
p99 31.36). Draw-call counters were unavailable. The earlier
[camera tournament](../results/standard-unreal/native-camera-tournament.json)
used a different rendering treatment and three trials, so these numbers
do not establish an improvement. Repeat matched trials before choosing a
projection on performance grounds.

The native editor build, TypeScript check and 34 Unreal bridge tests passed.
[Classic](../results/standard-unreal/classic-parity-release.png) and
[developed Cities & Knights](../results/standard-unreal/citiesKnights-parity-release.png)
were captured in the native runtime. The [ground inspection](../results/standard-unreal/citiesKnights-ground-parity-release.png)
shows remaining oversized grass and angular mountain surfaces. No matched
motion recording or blind human preference test was completed.

Would viewers now prefer Unreal in a blind comparison? Our engineering
assessment is no. The restored terrain and coast improve the strategic
scene, but the web view has more natural crop coverage, finer water detail,
more coherent surface variation and clearer visual context. Native ground
views still expose exaggerated vegetation and faceted surfaces. This is an
assessment of the captured views, not a measured user preference.

Next, prioritize crop and grass scale and coverage, water wavelet and
reflection parity, then scale-aware vegetation and contact shading. Match
the atmospheric and lighting treatments across views before scoring again.
