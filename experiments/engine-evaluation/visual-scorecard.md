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


## Siege engineering review, seed 123

Provisional engineering scores, 0–10. These reflect the cited views and are
not human artistic approval. [Web strategic](results/standard-unreal/three-citiesKnights-developed-comparison.png)
and [native strategic](results/standard-unreal/citiesKnights-parity-release.png)
share the developed Cities & Knights fixture. Framing is approximate and
native atmosphere is off. The [native baseline](results/standard-unreal/citiesKnights-orthographic-comparison.png)
shows the earlier treatment. Matching fixture hashes are in the sidecars.

| Category | Three.js | Unreal | Evidence and remaining difference |
| --- | --- | --- | --- |
| Mountains | 8 | 7 | Strategic pair shows restored ridges and pigments, with less consistent dark foothills. |
| Forests | 8 | 6 | Strategic pair shows shared placement but large, angular native crowns and weaker ground detail. |
| Agriculture | 8 | 6 | Strategic pair shows improved blade normals and more cover. Native rows remain pale and regular. |
| Ground materials | 8 | 6 | Strategic pair shows clay relief and rubble. Web ground has more visible microdetail. |
| Water | 7 | 6 | Strategic pair shows restored depth tint; native water has a bright coast and lacks distinct fading wavelets. |
| Coastlines | 8 | 7 | Strategic pair shows shared rounded profiles. Native foam remains more uniform. |
| Architecture | 8 | 6 | Strategic pair shows brighter native roofs and simpler visual contact. |
| Lighting | 7 | 7 | Strategic pair shows strong native direct light, with less consistent exposure across surfaces. |
| Shadows | 7 | 7 | Strategic pair shows clear native cast shadows; web contact shading differs. |
| Ground-level immersion | — | — | Matching ground review remains incomplete. [Web](results/standard-unreal/three-citiesKnights-ground.png), [native inspection](results/standard-unreal/citiesKnights-ground-parity-release.png). |
| Artistic cohesion | 8 | 6 | Strategic pair shows a more unified web palette and richer surface variation. |
| Environmental motion | — | — | Still images cannot establish motion quality. Matched playback review remains open. |

Scores cover this scene only. No claim of overall parity or human preference
has been established.
