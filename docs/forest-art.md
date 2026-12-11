# Forest terrain art pass

## Scope and design goals

This pass replaces the flat forest tile illustration with reusable low-poly woodland geometry while keeping world topology, terrain identity, productivity, and construction rules in the game engine unchanged. The visual target is a compact tabletop diorama: clustered foliage, a few narrow pine silhouettes among broadleaf trees, small ground details, soft directional light, and clear spaces for roads and settlements.

The production number is a screen-space indicator. It is an HTML overlay projected from the tile's world position into the viewport; it is not a mesh, sprite, or texture in the 3D scene. It can be hidden independently. That keeps the marker legible at camera angles while preserving the trees and terrain as environmental art.

## Implementation

- `packages/renderer/src/terrain/forest/forestComposition.ts` builds a deterministic composition from the world seed and tile ID. Dense, open, and mixed variants each use clustered placement. Broadleaf trees remain the majority, with pine models making up roughly one quarter of trees across variants.
- `packages/renderer/src/terrain/forest/forestVariants.ts` controls the per-variant tree/detail counts, cluster positions, and model weights.
- `packages/renderer/src/terrain/forest/forestModels.ts` defines reusable low-poly tree canopies and trunks, along with rocks, bushes, logs, grass, stumps, and flowers.
- `packages/renderer/src/terrain/forest/ForestTile.ts` batches repeated models with instanced meshes, applies seeded colors and transforms, and preserves clearings around roads and structures.
- `packages/renderer/src/terrain/forest/forestGround.ts` and `packages/renderer/src/terrainArt.ts` provide seeded forest floor artwork. Other terrain renderers are unchanged.
- `packages/renderer/src/index.tsx` adds the forest layer to the existing world scene. Production values are separately positioned in a DOM label layer using the same camera projection; they follow camera pan, zoom, rotation, and resize.
- `apps/web/src/ForestGallery.tsx` exposes deterministic forest variants, fixtures, camera and lighting controls, density controls, and live renderer counters.

## Visual iteration record

1. The first rendered forest established clustered low-poly tree silhouettes and the camera/light direction. Initial scale tuning made ground details too large and crowded the tile.
2. Detail and canopy scales were reduced, tree clusters were tightened, and ground geometry was clipped to the hex boundary. Follow-up camera checks showed the forest floor contained within the hex and the settlement clearing remained visible.
3. Narrow conifers were added as accents among the broadleaf trees to match the supplied original forest-tile reference. Road corridors and settlement clearings were widened and checked in the center-village and interior-road gallery fixtures.
4. The productivity number was removed from the 3D scene and reimplemented as a flat HTML overlay. Browser inspection confirmed that the indicator toggles off without changing the forest render; its final styling has no 3D mesh or depth/shadow treatment.

## Gallery verification

The Forest Hex Gallery is available from the main menu. It uses the same renderer and forest model code as gameplay. It includes single-tile, dense/open/mixed, adjacent forest, mixed terrain, village clearing, road clearing, and 19-, 37-, and 61-hex layouts. The production-indicator toggle was checked in Chrome: enabled shows the DOM label, disabled removes it while retaining the same forest composition.

The final browser views reported 30 FPS at each checked layout:

| Forest tiles | Draw calls | Triangles | GPU geometries | Textures |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 17 | 6,204 | 17 | 1 |
| 19 | 102 | 102,460 | 102 | 20 |
| 37 | 180 | 198,936 | 180 | 38 |
| 61 | 282 | 326,028 | 282 | 62 |

The HTML labels add no WebGL draw calls, triangles, geometries, or textures. Re-capture stress-layout counts after future model or renderer changes.

## References

The art direction uses the supplied forest-tile images as the primary target: mixed broadleaf canopies with occasional pine silhouettes, irregular clearings, and a small-scale tabletop feel. External visual context reviewed during the pass: [Catan 3D Edition](https://www.catan.com/sites/default/files/2021-06/682262_CATAN_3D_I4_small.png) and [Dorfromantik](https://superraregames.com/products/srg-109-dorfromantik-switch).
