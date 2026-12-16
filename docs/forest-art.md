# Woodland rendering and art studies

## Scope

Classic rules, production, construction legality, and world topology are unchanged. The production renderer now uses original instanced oak, pine and birch models with young, established and mature structures. Visual density is independent of dice tokens.

## Architecture

- `vegetationPlacement.ts` samples a seeded world-space lattice, applies coherent noise, edge suitability and local priority spacing. IDs derive from lattice coordinates. Canonical axial rounding assigns each point to a tile. Forest profiles cover open, mixed, evergreen, old-growth and regenerating woodland.
- `woodlandModels.ts` constructs tapered trunks, roots, branches, broadleaf clusters, pine boughs and birch bark marks. Each species and age shares a vertex-colored geometry across instances.
- `ForestTile.ts` batches trees and details. A shared shader bends foliage and low vegetation along the wind direction. Reduced motion and animation pause disable sway. Contact shadows use feathered vertex alpha.
- `woodlandClearings.ts` indexes road segments and rotated building footprints. Construction updates visibility matrices for affected instances and replaces the soft ground verge mesh. Unaffected trees retain their identities and transforms. The renderer retains the forest layer across ordinary game commands.
- Forest ground uses world-space color fields and a seamless procedural pigment texture. Ground color and texture are presentation only. Road and building clearances currently use straight centerline segments and footprint bounds.
- The Art Studio exposes woodland weights, variation, clustering, spacing, ground, wind and clearance settings. It supports named presets, JSON import and export, reset and diagnostic overlays for radii, density, species, coverage, edges, infrastructure, chunks, instances, shadows and assets. The Forest Gallery includes species, oak ages, terrain edges, construction, Classic and stress fixtures. Its recorder captures six seconds of the WebGL canvas where browser support is available.

## Reference study

These are design interpretations of public game materials, not imported game assets.

| Reference | Design lesson | HexLand application |
| --- | --- | --- |
| [The Settlers: New Allies](https://news.ubisoft.com/en-us/article/54IHIBPSLbTyrtzQchvDQj/the-settlers-new-allies-out-now-on-pc) | Woodland belongs in a working settlement landscape | Clear footprints and retain surrounding growth |
| [Clash of Clans](https://supercell.com/en/games/clashofclans/) | Strong silhouettes read at game scale | Exaggerated species forms and contrasting bark |
| [Tiny Glade](https://store.steampowered.com/app/2198150/Tiny_Glade/) | Miniature scenes benefit from soft, grounded detail | Feathered contact shadows and restrained wind |
| [Dorfromantik](https://www.toukana.com/dorfromantik/presskit) | Adjacent tiles should read as one landscape | World-space placement and floor color |
| [Northgard](https://store.steampowered.com/app/466560/Northgard/) | Distinct terrain and clearings aid strategy readability | Edge thinning and clear resource labels |
| [Foundation](https://www.polymorph.games/presskit/) | Organic development follows existing terrain | Localized settlement clearings |

## Asset provenance

The default trees, floor texture and undergrowth are original procedural HexLand code. No proprietary game models were copied.

The optional existing KayKit comparison remains available. Kay Lousberg's [Forest Nature Pack 1.0](https://kaylousberg.itch.io/kaykit-forest) is CC0. The original glTF, binary files and license are in `assets/source/kaykit-forest-nature-pack/`. Runtime copies live in `apps/web/public/assets/forest/kaykit/`. The comparison normalizes orientation and scale and shares the texture. Attribution is appreciated and not required. No new external asset was incorporated in this pass.

| Candidate | Evaluation |
| --- | --- |
| [KayKit](https://kaylousberg.itch.io/kaykit-forest) | CC0, lightweight and already integrated for comparison |
| [Quaternius Ultimate Nature](https://quaternius.com/packs/ultimatenature.html) | CC0, useful low-poly reference; not imported |
| [Kenney Nature Kit](https://kenney.nl/assets/nature-kit) | CC0, broad reusable collection; not imported |
| [Poly Haven](https://polyhaven.com/license) | CC0 library; detailed natural assets would need stylization and optimization |
| [OpenGameArt tree example](https://opengameart.org/content/low-poly-tree-1) | Example marked CC0; check each individual asset before reuse |
| [Blender Sapling](https://docs.blender.org/manual/en/latest/addons/add_curve/sapling.html) | Procedural modeling option; no generated assets or add-on code incorporated |

## Verification

The woodland tests cover 50 seeded layouts, canonical containment, stable IDs, spacing, density and species controls, token independence, clearing queries, settings validation and all nine model geometries. The renderer and simulator stabilization suites and workspace typecheck passed.

Browser studies use seed 42851. Screenshots include [before single](assets/woodland/before-single.jpg), [after single](assets/woodland/after-single.jpg), [before board](assets/woodland/before-board.jpg), [after board](assets/woodland/after-board.jpg), [species](assets/woodland/after-species-clean.jpg), [ages](assets/woodland/after-ages.jpg), [road](assets/woodland/after-road.jpg), [village](assets/woodland/after-village.jpg), [city](assets/woodland/after-city.jpg), [farmland](assets/woodland/after-farmland.jpg), [pasture](assets/woodland/after-pasture.jpg), [mountain](assets/woodland/after-mountain.jpg), [coast](assets/woodland/after-coast.jpg), and [Classic](assets/woodland/after-classic.jpg). Recordings include [wind](assets/woodland/wind-study.webm) and [clearing](assets/woodland/clearing-study.webm). They capture the gallery canvas, without HTML controls or labels.

### Browser stress observations

| Layout | Before calls / triangles | After calls / triangles | After geometries / textures | Frame p95 / p99 |
| --- | --- | --- | --- | --- |
| Single | 25 / 20,876 | — | — | — |
| Adjacent | 57 / 82,836 | — | — | — |
| 19 forest hexes | 111 / 186,620 | 113 / 243,890 | 112 / 13 | 11.2 / 14.6 ms |
| 37 forest hexes | — | 191 / 444,691 | 190 / 15 | 10.1 / 10.5 ms |
| 61 forest hexes | — | 287 / 727,880 | 286 / 17 | 10.6 / 12.0 ms |

The in-app browser reported about 120 FPS for the settled stress scenes, with CPU render p95 of 0.6, 1.1 and 1.2 ms respectively. The scenes contained 201, 397 and 700 tree instances. These are environment-specific rolling samples, not a hardware guarantee. The 19-hex triangle count increased about 31%. Baseline frame percentiles were not captured reliably. GPU time and actual GPU texture memory were unavailable. Earlier intermediate captures are retained for visual comparison.

[CPU benchmark](assets/woodland/cpu-benchmark.json) measures 30 warmed iterations of placement and clearance queries in Node. Reproduce with `pnpm exec tsx scripts/benchmark-woodland.ts`. This excludes WebGL rendering and is not comparable to browser frame time.

## Limitations and next refinements

- The models are procedural and intentionally stylized. Review individual trees at gameplay zoom before adding more geometry.
- Diagnostic heat maps approximate fields at sampled points. Shadow and asset rings identify candidate instances and species, rather than measuring GPU shadow coverage or memory per asset.
- Spatial clearings use straight segments and rectangular building bounds. Curved junction footprints and exact mesh silhouettes would improve precision.
- Ground detail includes contextual ferns and mushrooms. Moss-covered logs and more varied dead wood remain refinements. Environmental life remains optional and unimplemented.
- Instancing is per species and age across the board. Chunk-level culling and LOD are candidates if profiling shows a need. A long-duration mobile GPU benchmark remains outstanding.
- The gallery provides species and age comparisons. Ground and undergrowth weights can be adjusted in the woodland laboratory.
