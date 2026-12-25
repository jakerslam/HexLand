# Experiments

## Woodland variants and PCG

**Problem** Repeating tree crowns and weak ground contact in the hybrid island.

**Previous approach** Hand-placed island dressing and a single-kit forest study.

**Technique** Source-derived woodland variants, native PCG forest masks and a
locked ground view. See [asset provenance](../../experiments/engine-evaluation/unreal/migration/WOODLAND-VARIANTS.md)
and [capture evidence](evidence/README.md).

**Decision** Evaluate the showcase and both seeded PCG regions before promotion.
Keep the old island available. Record results and limitations in the session
review when evidence is complete.

## Locked native capture

**Problem** Historical captures lacked actual camera transforms and useful
sampling windows.

**Technique** Fixed camera, runtime cvars, frame intervals, image hashes and
source revision. Use the script described in [evidence](evidence/README.md).

**Decision** Experimental until repeated on matched builds. A capture from a
dirty tree is not a clean reproducible checkpoint.

## Ground-level polish cycles

The problem is a sparse, flat-looking uphill approach. The previous hybrid
island uses individual tree placements and flat path strips. The locked
[baseline and passes](evidence/README.md) compare the alternatives.

- Pass 1 adds source-derived tree variants, seeded stands and low cover.
  It improves variety but reads as small, isolated saplings in this view.
- Pass 2 adds larger trees, foundation blocks and varying-width path strips.
  The visible rectangular steps are a regression. Keep this map for study only.
- Pass 3 replaces the strips with continuous Blender-authored ribbons and adds
  deeper supports. The path silhouette is smoother, but its material renders
  white in the locked view. This pass is rejected pending material correction.

The implementation effort includes Blender source generation, Unreal import,
map assembly, and matched runtime captures. Single-run timings are recorded
in [Metrics](METRICS.md). No pass has received human artistic approval.

Pass 4 introduced an explicit matte soil material. It was generated as an
intermediate map without a separate locked capture. Pass 5 added edge trees
and a city support block. The support obscured the approach and the soil
pattern was too strong. Pass 6 removes that block and softens the soil.
The path reads more clearly, but ground contact and canopy coverage still
fall short of the target. Retain the maps as experiments. The approved hybrid
remains the default pending human art review.

## Procedural woodland

The prior authored placements do not establish reuse across generated maps.
The shared Unreal PCG graph now samples a tagged forest surface derived from
the authoritative world export. The Blender export excludes triangles above a
0.45 rise/run slope. Two saved regions, seeds 456 and 789, reloaded with 22
and 25 tree instances respectively. All six tree variants were present.
The graph is experimental for flat regions. Road and building exclusions,
spherical alignment, and gameplay-scale visual review remain open.

Rebuild the export with `HEX_PCG_SEED=456 HEX_PCG_OUTPUT=<directory>`
and `node --import tsx experiments/engine-evaluation/unreal/tournament/export_pcg_region.ts`.
Run `tournament/build_pcg_region.py` with Blender and the same output
directory. In the full Unreal editor run
`Content/Python/create_woodland_region.py` with the seed set in
`HEX_PCG_SEED` and the exported FBX files under `tournament/regions/<seed>`.
The creation script refuses to overwrite an existing map. Use
`Content/Python/regenerate_woodland_region.py` for saved regions and
`Content/Python/verify_woodland_regions.py` to verify both.

Pass 7 adds original Blender-authored understory and stones in clustered
terrain-aware placements outside the path. The [locked view](evidence/ground-pass7.png)
shows more ground detail. The scene still has suspended buildings and limited
canopy. Keep it as an experimental candidate for further art review.

## External acquisition siege

[Evidence and decisions](ACQUISITION-SIEGE.md) record imported external content,
matched native captures, performance and unresolved quality issues. The
experimental village does not replace the approved woodland.

The KayKit Forest Nature grass, bush and rock candidates now run through a
native PCG graph in copies of generated Classic forest regions 456 and 789.
The graph filters by the existing forest-surface tag, and therefore does not
paint these meshes across the complete board. A coastal water material fills
the omitted lake/ocean areas under the land mesh. The region exporter now emits
exactly six outer vertices per flat-top cell, matching `axialToWorld` and the
30° axial neighbor axes. Before this fix, the corners were rotated by 30°,
which made adjacent cells overlap and left triangular gaps. Seed 456 generated
52 grass, 33 bushes and 12 rocks; seed 789 generated 59, 37 and 10. The two runtime
captures are [seed 456](evidence/generated-understory-456.png) and
[seed 789](evidence/generated-understory-789.png). The current scene remains a
terrain prototype: surface color is pale, mature canopy is not readable at
strategic distance, and buildings/roads/shore are absent. This is evidence of
procedural integration, not an A+ island or art approval. The graph and maps
remain experimental.

## Riverbank contact (isolated hydrology successor)

The seed-123 native hydrology screenshot shows orange banks and clipped
headwaters. Two CC0 Poly Haven riverbank PBR sets were acquired and prepared.
The material-only Blender render of actual bridge geometry exposed a floating
bank. Shared carved heights reduced the gap but did not match the triangulated
terrain; reusing Three.js ray queries on the export reduced 613 sampled
outer-edge gaps >20 cm to zero (616 hits, six no-hit mouth vertices; ~3 cm
offset). No changes to water, authoritative terrain, gameplay or default
runtime. Prepared separate bank tangents and locked camera/material switches
are not Unreal-compiled. See [candidate](../../experiments/engine-evaluation/unreal/tournament/candidates/riverbank-materials/README.md).

## Headwater composition (isolated successor, Dec 25)

Adapted the production Three.js source-width taper to the shared native
hydrology. Source 2.40→1.32 m, seed-123 terrain regain max 5.41 m.
Recomputed carved mountain normals/pigments with production slope/face
logic; median angle to actual triangle normal 62.76→6.93 degrees.
Across three seeded exports sampled water did not pierce terrain, before or
after. Prior screenshot's apparent clipping is not proved to be actual
terrain intersection. Locked Blender island and headwater comparisons
remain geometry proxies, not approved art or native proof.
See [candidate](../../experiments/engine-evaluation/unreal/tournament/candidates/headwater-composition/README.md).
