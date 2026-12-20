# Visual review scorecard

Score each renderer independently from 0 to 10 using matched captures. A blank
score means a human review is pending. Record capture paths, seed, state hash,
settings and reviewer alongside each score. Do not treat an experimental
material as the default renderer.

| Area | Three.js | Unreal | Evidence / review focus |
| --- | --- | --- | --- |
| Terrain | — | — | Continuity, seams and ground contact |
| Mountains | — | — | Silhouette, strata and foothills |
| Vegetation | — | — | Density and canopy at both scales |
| Water | — | — | Day and night, coast and wakes |
| Buildings | — | — | Material fidelity and placement |
| Characters | — | — | Rig motion and equipment |
| Lighting | — | — | Exposure and contact shadows |
| Environmental motion | — | — | Clouds, windmills and water |
| Strategic readability | — | — | Labels and target visibility |
| Ground immersion | — | — | Village and forest views |
| Artistic cohesion | — | — | Matched scene review |
| Performance | — | — | Repeated frame times and stalls |

## Capture manifests

Run the existing native or Three.js capture scripts with matched fixtures.
Provide a JSON file with seed, scenario, renderer, viewport, projection,
environment, graphics and camera fields. Include stateFile pointing to the
authoritative fixture when available. Then run

    node experiments/engine-evaluation/visual-manifest.mjs capture.png settings.json

The sidecar records the commit, dirty working tree flag, image hash and optional
state hash. Record actual camera settings in the input metadata. Capture scripts
currently do not populate all settings automatically.

## Engineering review, seed 123

These are provisional reviewer assessments on a 0–10 scale, not human art
approval. The score reflects the cited view only. Unmatched views remain
unscored. The coastal and grove studies are opt-in.

| Area | Three.js | Native | Evidence |
| --- | --- | --- | --- |
| Strategic vegetation | 8 | 6 | [Web](results/standard-unreal/three-citiesKnights-developed-comparison.png) has denser fields and more varied foliage. [Native](results/standard-unreal/citiesKnights-orthographic-comparison.png) has visibly regular crop rows. |
| Strategic water | 7 | 6 | Web has subtle streaks and a stronger shallow-water transition. [Native study](results/standard-unreal/citiesKnights-coastal-water-study.png) adds moving normals and depth tint, with a soft repeating pattern. |
| Ground vegetation | — | 5 | [Native grove](results/standard-unreal/citiesKnights-ground-grove-study.png) shows roots and foliage detail. Trunks remain faceted and terrain contact needs work. No matched web ground capture reviewed. |
| Globe overview | — | 5 | [Native continuous view](results/standard-unreal/continuous-globe-seed123.png) reaches the globe and returns. The coarse atlas lacks a seamless regional overlay. |

Scores compare the specific views, not the renderers as a whole. Material,
animation, night, performance and interaction quality need further matched
review. Preserve the approved defaults until visual acceptance.

The matched [lighting reference](results/standard-unreal/citiesKnights-lumen-study-reference.png)
and [strategic lighting study](results/standard-unreal/citiesKnights-strategic-lighting-study.png)
retain similar board readability in daylight. Ground and night lighting
remain unscored. The [two-trial report](results/standard-unreal/native-lighting-tournament.json)
records the GPU timing difference.
