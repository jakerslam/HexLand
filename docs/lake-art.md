# Lake terrain art pass

## Goals

Give the lake tiles a more legible water surface without changing their resource output or map rules. This pass adds shallow-water color, shoreline accents, deterministic wave relief, and lifted ripple crests while keeping production values as separate translucent screen-space indicators.

## Implementation

- `packages/renderer/src/terrain/lake/lakeGround.ts` creates a seeded water texture with a cool depth gradient, muted shallows, small shore stones, reed accents, and broken highlights.
- `packages/renderer/src/terrain/lake/LakeTile.ts` builds low-relief wave crests for all lake tiles in one batched geometry. Their layout follows the world seed and tile ID.
- `packages/renderer/src/terrain/lake/lakePalette.ts` centralizes water, foam, shallows, and shoreline colors.
- `packages/renderer/src/index.tsx` uses a displaced hex surface for lakes and adds the ripple layer to the normal world scene. Roads, buildings, and production indicators remain separate overlays.
- `apps/web/src/LakeGallery.tsx` provides single tile, shoreline, scattered-lake, and 19/37/61-hex previews with controls for wave relief, wave density, camera, and lighting. Open it from the main menu with **Lake Gallery**.

## Browser review

The first pass improved the color and wave pattern, but the low-relief surface read too flat at the default camera. The second pass increased the height variation and raised the crest ribbons so the water shape reads from the normal board angle. The gallery lets us tune wave strength and density without changing simulation state.

Final Chrome renderer measurements:

| Layout | FPS | Draw calls | Triangles | GPU geometries | Textures |
| --- | ---: | ---: | ---: | ---: | ---: |
| Single lake tile | — | 9 | 1,604 | 8 | 1 |
| 61-hex lake stress layout | 120 | 273 | 97,492 | 272 | 62 |

The single-tile FPS field had not settled when captured. The 61-hex layout held at 120 FPS with seeded, per-tile water textures.
