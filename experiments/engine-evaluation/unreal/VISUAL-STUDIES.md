# Native visual studies

These studies remain opt-in pending artistic approval. They use the existing
world and never change the authoritative game state.

## Coastal water

`-HexCoastalWater` builds a bounded, vertex-tinted surface from the production
rounded coastline. The material uses two scrolling samples of an original
periodic normal texture. Maps with concealed tiles skip the coast-distance study at creation. The flat surface outside the study uses the matching deep
water material. Spherical regions use the same projected surface.

Matched seed 123 captures show [Classic](../results/standard-unreal/classic-coastal-water-study.png)
and [developed Cities & Knights](../results/standard-unreal/citiesKnights-coastal-water-study.png).
Compare the [native baseline](../results/standard-unreal/citiesKnights-orthographic-comparison.png).
The water has more depth and motion, but the ripple pattern remains somewhat
soft. Reflections, animated shoreline foam and night-water quality remain open.
The additional grid is generated at map creation and retained during play.

Regenerate the normal texture with `migration/create_water_normal.py`
(requires NumPy), then run `Content/Python/create_coastal_water_study.py`
through Unreal's Python commandlet. Capture with
`capture-standard.py --modes citiesKnights --profile-fixture --comparison-view
--orthographic --coastal-water --suffix=-coastal-water-study`.

## Grove

`-HexGroveStudy` uses the original woodland geometry with buttress roots and
spatial canopy pigment variation. The existing instanced placement is preserved.
[Strategic](../results/standard-unreal/citiesKnights-grove-study.png) and
[ground](../results/standard-unreal/citiesKnights-ground-grove-study.png)
captures show the study. Trunks remain visibly faceted at ground level and the
forest distribution still needs review.

Regenerate with Blender and `prepare_grove_study.py`, then run
`Content/Python/import_grove_study.py` through the Unreal Python commandlet.
The source geometry is derived from HexLand's existing woodland data.
