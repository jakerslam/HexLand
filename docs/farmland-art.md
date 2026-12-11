# Farmland tile art pass

## Direction

Build a sunny, readable wheat field in the same low-poly, hand-painted world as the Forest and Mountain tiles. Repeating crop clusters should read as planted rows when zoomed out and resolve into small golden heads and green leaves when inspected closely. This is a renderer-only pass: terrain identity, resource generation, topology, production, and construction rules remain unchanged.

## Implementation

- `packages/renderer/src/terrain/farmland/farmlandGround.ts` gives fields a warm, matte soil base with shallow furrows, stubble, and small ground flecks.
- `packages/renderer/src/terrain/farmland/farmlandComposition.ts` places deterministic, seeded crop clusters in staggered rows across the whole field. Screen-space production markers and buildings layer above the crops.
- `packages/renderer/src/terrain/farmland/FarmlandTile.ts` batches four-stalk wheat clusters into instanced meshes. Clusters beside built roads become translucent so the flat road surface stays readable.
- `packages/renderer/src/terrainArt.ts` routes farmland ground textures to the new field texture; crop models remain separate 3D geometry.
- `packages/renderer/src/index.tsx` uses the farmland layer in normal games and exposes crop-density control to gallery previews.
- `apps/web/src/FarmlandGallery.tsx` provides single-field, mixed-terrain, village, road-corridor, and 19/37/61-hex layouts with camera, light, density, production-marker, boundary, and infrastructure controls. Open it from the main menu with **Farmland Gallery**.

## Browser review

Chrome review confirmed a single field, a built road corridor, a village clearing, and the 19-hex layout. The road stays visible through the field, and the 19-hex fixture reported 120 FPS with 284,532 triangles on the review machine. Renderer and web TypeScript checks pass. These layouts are art fixtures and do not change gameplay.
