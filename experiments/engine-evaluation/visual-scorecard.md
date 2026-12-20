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
