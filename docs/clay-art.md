# Clay tile art

## Art direction

Clay tiles are sculpted as red sandstone quarry landscapes. Broad stepped mesas and broken shoulders rise around an asymmetrical excavated basin, with a cut leading out through the surrounding rock. The surface uses warm terracotta strata, darker cliff faces, and small angular rubble. It is a low-poly game-board interpretation of the supplied Catan and quarry references; it changes rendering only.

## Implementation

- `packages/renderer/src/terrain/clay/clayComposition.ts` supplies a deterministic per-tile height field and places rubble along the quarry rim and escarpment feet.
- `packages/renderer/src/terrain/clay/ClayTile.ts` tessellates the field into a faceted 3D surface, shades exposed strata and cliff walls, and fades terrain detail across existing road paths.
- `packages/renderer/src/terrain/clay/clayGround.ts` supplies the underlying clay soil texture.
- `packages/renderer/src/index.tsx` draws clay boundaries close to the terrain surface and assembles the clay art with the rest of the board.
- `apps/web/src/ClayGallery.tsx` offers single and mixed tiles, structure and road fixtures, multi-tile stress layouts, deterministic seeds, landform and rubble controls, and camera/light controls. Open **Clay Gallery** from the main menu.

Production numbers remain 2D screen-space overlays. The landform does not alter deposits, resource production, tile topology, or construction rules.

## Review

The updated single-tile gallery and a standard game board were visually reviewed in the browser. The terraced relief and basin render on both surfaces, and production labels remain independent overlays. Dense-map performance and all camera angles have not been exhaustively profiled.
