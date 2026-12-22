# Foundation masonry intake — Woodland v7, 2026-12-22

**Prepared, not imported/integrated/adopted.** The owner’s Unreal Mac was offline; no new native render, performance measurement, gameplay or default-map change was made.

## Reference-driven target
The ground paintover uses the clean native `Island_hybrid_woodland_v7` screenshot from 7fcd9198857eaa572ef5fab13d953a6d5e7d70c3 (UE 5.9, Mac arm64, 1280×800, camera [-6500,1400,650] cm, pitch/yaw/roll [14.394756,138.468229,0], 65° horizontal FOV, authored daylight). Source SHA-256: `4acdf0e07f59cb94852ba39c7fda67788b18f074703f960232f17de3d41c255b`. Reference styling: [previous ground target](../../../../../../docs/studio/evidence/ground-target.png), Art Bible, warm timber/stone/blue roofs. Latest generated target SHA-256 `031165e56704483d9b89994dcdbdd5cb39d062e1830c7db67d8b50dbc841beda`. The strategic companion uses the archived diagnostic [v7 aerial](../../../../../../docs/studio/evidence/v7-aerial.png), SHA-256 `5ccfdd05fd6a97551d098340abee34475f07b214d0676b826e553a779f383ebd`, target SHA-256 `7b960f3c6382574934f9164b02754996bcce6e0695e502dbe1e784281e616d51`. Both generated targets are privately delivered art illustrations, not pixel-exact captures or approval. The aerial's separate camera is not a matched performance benchmark. Generated silhouettes and coast edges drift slightly; never derive topology or actor placement from the artwork.

- Ground callout 1: individual stepped masonry under floating buildings; no obstructive common plinth; preserve footprints, doors and path clearance.
- Ground 2 / aerial 2: keep the same visible route and junctions; retain existing acquired grass/path materials from External Village v5, not a new road.
- Ground 3 / aerial 1: mature overlapping crowns only in woodland patches/edges, varied height, preserve open resource spaces and settlement readability. Compare existing v5 before using the previously prepared distinct Quaternius canopy subset.

## Acquired PBR candidates
Two original no-cost [CC0](https://polyhaven.com/license) Poly Haven source sets from Charlotte Baglioni and Dario Barresi/Dimitrios Savva:
- [Stone Wall 05](https://polyhaven.com/a/stone_wall_05), coursed rectangular masonry (2.1 m width). More restrained gray-brown foundation option; evenly spaced blocks read more regular than the art target.
- [Rock Wall 06](https://polyhaven.com/a/rock_wall_06), irregular dry rubble (1.3 m width). Better silhouette/joint pattern for a rubble underpinning, but the unmodified swatch is pale and dense; try muted gray/ochre tint and coarser material scale before approving. The separate existing Quaternius Wall_UnevenBrick_Straight/Floor_Brick and Kenney stone stairs are already available; do not reimport them. Use existing foundation geometry with UVs appropriate to a tiled material rather than replacing the original atlas or scaling whole buildings.

Each has 1K original base color (sRGB), roughness and AO (linear), normal DX for Unreal and normal GL for Blender (linear). Exact URLs, MD5 and SHA-256, sizes, source authors and color spaces in per-material manifests. All ten JPEGs downloaded, matched provider checksum and size, decoded at 1024², and loaded in Blender. CPU Cycles 512² material swatches use normal strength .35; these are material previews, not native renders. No displacement is needed for the initial low-cost comparison. Source archives and swatches delivered separately; reconstruct via:

```sh
python3 prepare.py /tmp/hex-masonry-candidates
# Alternatively use the unpacked offline source bundle:
python3 prepare.py /tmp/hex-masonry-candidates --source /path/to/bundle
blender -b --threads 4 --python-exit-code 1 --python render_swatch.py -- /tmp/hex-masonry-candidates/rock_wall_06
```

The downloader pins exact content; it refuses an existing destination or corrupt source. Tested all ten maps from local copies, corruption rejection, and no overwrite. The swatch is a neutral diagnostic plane, not custom game geometry.

## Native decision next
1. At clean tournament ref, perform the separately triggered v7 capture. Then compare v7 → External Village v5 → v7 under the same camera, flags, launcher, hardware, settings and timings (see studio evidence README and acquisition siege). Obtain a matched strategic view too; prioritize contact and road readability before canopy decisions. Existing v5 uses acquired architecture and textured path; it is not approved.
2. If foundations remain visibly deficient, compare existing acquired stone modules/material against Rock Wall 06 and Stone Wall 05 on only an isolated study copy; use the native texture import pipeline with DX normals, linear roughness/AO, sRGB base color. Validate per-building contact, playable entrances and preserved collisions/road exclusions; avoid one giant block. Only change the foundation geometry/material necessary; original topology, buildings, Three.js and all approved maps stay intact.
3. Capture both scales and repeated frame timings before any recommendation; add canopy candidate only if comparison identifies a gap. Keep the original asset family and v7/v5 fallback, review actual result independently if available and seek owner approval before promoting any replacement.
