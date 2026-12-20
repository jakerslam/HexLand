# Native visual studies

The coastal water and grove studies have been superseded by the integrated
visual parity work in [Visual Parity Siege](VISUAL-PARITY-SIEGE.md). Other
studies remain opt-in. Presentation does not change authoritative game state.

## Coastal water

The default now builds a bounded, vertex-tinted surface from the production
rounded coastline. The material uses two scrolling samples of an original
periodic normal texture. Maps with concealed tiles skip the coast-distance study at creation. The flat surface outside the study uses the matching deep
water material. Spherical regions use the same projected surface.

Matched seed 123 captures show [Classic](../results/standard-unreal/classic-coastal-water-study.png)
and [developed Cities & Knights](../results/standard-unreal/citiesKnights-coastal-water-study.png).
Compare the [native baseline](../results/standard-unreal/citiesKnights-orthographic-comparison.png).
The water has more depth and motion, but the ripple pattern remains somewhat
soft. Reflections, animated shoreline foam and night-water quality remain open.
The additional grid is generated at map creation and retained during play.
Use `-HexLegacyWater` for the previous flat-water comparison.

Regenerate the normal texture with `migration/create_water_normal.py`
(requires NumPy), then run `Content/Python/create_coastal_water_study.py`
through Unreal's Python commandlet. Capture with
`capture-standard.py --modes citiesKnights --profile-fixture --comparison-view
--orthographic --coastal-water --suffix=-coastal-water-study`.

## Grove

The default uses woodland meshes exported from the shared source with authored
normals and pigments. `-HexLegacyWoodland` restores the previous imported trees.
The earlier grove study below remains useful for historical comparison.
[Strategic](../results/standard-unreal/citiesKnights-grove-study.png) and
[ground](../results/standard-unreal/citiesKnights-ground-grove-study.png)
captures show the study. Trunks remain visibly faceted at ground level and the
forest distribution still needs review.

Regenerate with Blender and `prepare_grove_study.py`, then run
`Content/Python/import_grove_study.py` through the Unreal Python commandlet.
The source geometry is derived from HexLand's existing woodland data.

## Continuous globe experiment

Launch with `-HexLandRuntime -HexSphere -HexContinuousGlobe` and cycle views
with V. The camera interpolates its focus and distance between the regional
chart and the globe center. The physical radius comes from the existing
spherical binding. Regional fog is disabled for the globe and restored on
return. No gameplay topology or commands change.

Run `bash experiments/engine-evaluation/unreal/test-continuous-globe.sh`
with the bridge running. The native smoke test enters and returns and captures
[seed 123](../results/standard-unreal/continuous-globe-seed123.png).
The overview atlas is oriented to the regional frame. Its coarse cells and
the scenario chart are not yet an exact spatial overlay. A smooth camera path
has been exercised, while seamless surface transitions and long-distance
navigation still need visual review. This remains opt-in.

## Native camera and sky profiling

Run `node experiments/engine-evaluation/unreal/profile-camera-tournament.mjs`
with the bridge running. The [camera report](../results/standard-unreal/native-camera-tournament.json)
uses three alternating trials, the same saved developed-board fixture,
1280 × 800 and a 60 FPS cap. Framing is approximate. The last 300 of 600 CSV
frames give a mean of 21.05 ms perspective and 25.02 ms orthographic.
GPU time is close to total frame time, while game-thread means are around
1.7 and 2.6 ms. Draw-call counters were unavailable. This measures the native
editor game viewport on Metal and does not establish a Three.js comparison.

Set `HEX_PROFILE_SKY_STUDY=1` for the live/cached sky tournament.
`-HexCachedSky` captures the skylight after startup and on night changes
instead of continuously. The default remains live capture pending review.


## Strategic lighting experiment

`-HexStrategicLighting` disables Lumen diffuse indirect and reflections for
the process. Direct light and skylight remain enabled. It is opt-in because
ground-level and night quality need separate approval. Compare the matched
[full lighting](../results/standard-unreal/citiesKnights-lumen-study-reference.png)
and [strategic lighting](../results/standard-unreal/citiesKnights-strategic-lighting-study.png)
captures. The board remains readable in both. Reflections and indirect
lighting are reduced in the study.

Run the same tournament with `HEX_PROFILE_LIGHTING_STUDY=1` and optionally
`HEX_PROFILE_TRIALS=2`. On the native Mac Metal viewport, two alternating
trials at 1280 × 800 and a 60 FPS cap measured 19.49 ms mean frame time
with Lumen and 16.67 ms with strategic lighting. Mean GPU time fell from
19.29 ms to 12.77 ms. The latter frame time is capped, so it does not measure
maximum throughput. See the [lighting report](../results/standard-unreal/native-lighting-tournament.json).
The [cached-sky report](../results/standard-unreal/native-sky-tournament.json)
measured 19.49 ms live and 19.36 ms cached across two trials. That small
difference does not justify changing the default.

The ground-view HUD now hides strategic board markers. The
[ground capture](../results/standard-unreal/citiesKnights-ground-hud-review.png)
shows the reduced overlay. The ground scene still has faceted trunks and
needs additional terrain and building review.
