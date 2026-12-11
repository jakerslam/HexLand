# Mountain terrain art pass

## Goals

Replace the flat triangular mountain illustration with a compact, sculpted low-poly mountain group. The tile should feel rocky and layered, with uneven snowcaps and scattered scree. Keep production numbers as translucent screen-space indicators; they remain separate from the 3D landscape. This pass changes rendering only, not terrain identity, resource output, topology, or construction rules.

## Implementation

- `packages/renderer/src/terrain/mountain/mountainComposition.ts` places a seeded cluster of major peaks, smaller side ridges, and base stones. Seed plus tile ID keeps the same world reproducible. Mountain silhouettes and debris avoid the production marker, settlement clearings, and roads.
- `packages/renderer/src/terrain/mountain/mountainModels.ts` builds irregular, faceted rock geometry with partial snow patches. Rock and snow colors are vertex colors on a single batched mesh. Surface and boulder materials use diffuse Lambert shading to avoid glossy highlights.
- `packages/renderer/src/terrain/mountain/MountainTile.ts` batches the mountain meshes and boulders across the board and leaves visible space for settlements.
- `packages/renderer/src/terrain/mountain/mountainGround.ts` supplies a subdued mineral scree texture without the previous flat mountain silhouettes.
- `packages/renderer/src/index.tsx` renders mountain relief in the same world scene as forest and infrastructure. The production badge remains a separate HTML overlay.
- `apps/web/src/MountainGallery.tsx` adds single-tile, mountain-range, mixed-terrain, village-clearing, road-corridor, and 19/37/61-hex previews, plus peak, snow, camera, lighting, and detail controls. Open it from the main menu with **Mountain Gallery**.

## Browser review

The first pass read as three isolated, glossy points. The updated pass adds side ridges, a wider cluster of lower rock forms, and more boulders around the mountain bases. Lambert shading removes specular glints while retaining directional facets. Browser inspection confirmed that the village clearing stays open and an interior road remains visible through its corridor. Production circles remain screen-space badges and are slightly translucent.

Renderer measurements from Chrome:

| Layout | FPS observed | Draw calls | Triangles | GPU geometries | Textures |
| --- | ---: | ---: | ---: | ---: | ---: |
| Single tile | 120 | 9 | 789 | 9 | 1 |
| 19-hex stress | — | 93 | 18,723 | 93 | 1 |
| 61-hex stress | 120 | 273 | 60,286 | 273 | 2 |

The 19-hex readout was captured during layout refresh before the FPS window settled; its other counters were stable. The 61-hex board held 120 FPS. These gallery layouts are presentation fixtures; they do not alter gameplay.
