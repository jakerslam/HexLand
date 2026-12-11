# HexLand Material Library and Material Lab

## Art direction and research

HexLand uses authored, miniature terrain rather than photoreal scanning. The shared visual target is a hand-painted board game world: broad readable color fields, tactile geometry, restrained surface marks, warm building materials, and surface detail that still reads at normal board zoom. The supplied visual references establish the immediate target; public game references below were used to check how that target holds up across environments and construction materials. No reference artwork or extracted game texture was copied into HexLand.

| Reference | Material and surface takeaway |
| --- | --- |
| Clash of Clans | Keep resource and building silhouettes recognizable at a compact mobile scale; use warm material variation and clear object highlights. The official game page and scenery updates were treated as visual references only. |
| Dorfromantik | Keep tile-scale color fields calm and distinctive, with painted variation that supports the miniature landscape instead of competing with it. Toukana describes its art style as having a hand-painted board-game feel. |
| Northgard | Preserve readable biome regions and clear resource clusters from an overhead strategy camera. |
| The Settlers: New Allies | Give timber, masonry, crops, and roads different material cues while keeping them coherent in a populated settlement. |
| Warcraft III: Reforged | Use lighting and broad surface value changes to clarify form; avoid copying its higher-detail art or pushing HexLand toward realism. |
| Albion Online | Use large biome-level color and material differences, with the official world-overhaul material as a reference for outdoor surface cohesion. |
| CATAN 3D Edition | Favor tactile terrain forms and hand-painted color variation. CATAN describes the edition's terrain as hand-sculpted and hand-painted. |

Public references reviewed: [Clash of Clans](https://supercell.com/en/games/clashofclans/), [Dorfromantik press kit](https://www.toukana.com/dorfromantik/presskit), [Northgard screenshots](https://store.steampowered.com/app/466560/Northgard/), [The Settlers: New Allies](https://www.ubisoft.com/en-us/games/the-settlers-new-allies), [Warcraft III: Reforged press kit](https://blizzard.gamespress.com/en-GB/Warcraft-III-Reforged-Launch-Press-Kit), [Albion Online visual overhaul](https://albiononline.com/news/visual-overhaul-shorts), and [CATAN 3D Edition](https://www.catan.com/catan-3d-edition).

The rendering implementation follows Three.js texture guidance: color textures use sRGB, repeating textures use repeat wrapping, and modest anisotropy is enabled for oblique views. The first implementation uses flat SVG color maps and the existing vertex-colored geometry; it does not add normal or ambient-occlusion maps, custom shaders, or photoreal source imagery. See the [Three.js Texture reference](https://threejs.org/docs/pages/Texture.html).

## Material and asset provenance

All production maps are original HexLand SVGs at 256 × 256. They are neutral grayscale patterns; the registry's base color, the model's vertex color, and lighting provide the hue. This lets one hand-authored pattern support multiple related materials without washing out biome colors or roof ownership tints.

| Source file | Reused for |
| --- | --- |
| `packages/renderer/src/materials/textures/grass.svg` | Meadow, forest and agricultural foliage, grass blades, bushes |
| `packages/renderer/src/materials/textures/soil.svg` | Forest floor, dirt, clay, cultivated ground, plaster, and worn paths |
| `packages/renderer/src/materials/textures/stone.svg` | Mountain rock, gravel, masonry, cut stone, and muted metal variation |
| `packages/renderer/src/materials/textures/timber.svg` | Bark, timber, boards, wooden shingles, painted wood, and crop grain modulation |
| `packages/renderer/src/materials/textures/roof.svg` | Roof tiles and fired-brick surfaces |
| `packages/renderer/src/materials/textures/water-detail.svg` | Lake color variation and subtle surface grain beneath the scattered highlight geometry |

The SVGs were authored for this repository; no externally sourced image, model, font, or texture asset is used. There are no external creator, attribution, or license obligations for these files. The repository does not currently specify a separate project license. Poly Haven, ambientCG, and Kenney were checked as possible CC0 sources ([Poly Haven license](https://polyhaven.com/license), [ambientCG license](https://docs.ambientcg.com/license/), [Kenney support](https://kenney.nl/support)); none were downloaded because their available photo and general-purpose asset styles would need unnecessary adaptation for this pass. Proprietary game assets remain reference-only.

## Registry and runtime

`packages/renderer/src/materials/materialRegistry.ts` defines stable typed material IDs, base colors, roughness/metalness, texture source, scale, and provenance. Its families cover:

- **Terrain:** grass, forest soil, exposed dirt, agricultural soil, clay, mountain rock, gravel, shoreline sand.
- **Vegetation:** bark, conifer and broadleaf foliage, bushes, grass blades, crops.
- **Architecture:** timber, wood planks, plaster, rough and cut stone, brick, roof shingles and tiles, painted wood, metal.
- **Infrastructure:** worn dirt, compacted soil, gravel road, cobblestone.
- **Water:** deep, shallow, shoreline, and surface detail.

`createMaterialRuntime()` caches texture objects by source and transform settings, applies `SRGBColorSpace`, repeat wrapping, and anisotropy 4, and disposes its textures with the scene. Static terrain meshes share one material per stable terrain material ID; dynamic terrain and buildings resolve maps through the same registry. Material Lab aliases map future road, shoreline, or material variants onto an existing production surface only in the preview scene.

Terrain UV origins and rotations are derived from `world.seed` and tile ID. This changes which patch is sampled without creating a separate image or texture object for every hex. Agricultural furrows retain their direction. Roads use world-space UVs, buildings use world-space projected UVs, and vegetation uses UVs authored on the existing low-poly meshes. No simulation seed, tile classification, graph, or rules state is changed.

## Production integration

The registry is used by the production renderer in:

- Terrain hexes and relief: pasture, forest floor, cultivated soil, clay hills, mountain rock, gravel, and lake surface.
- Forests: trunks, broadleaf and conifer foliage, bushes, grass, logs, and stumps. Existing vertex colors retain species and instance variation.
- Farmland: dimensional crop heads receive a subtle timber-grain modulation; crop rows remain geometry.
- Buildings: plaster, timber, planks, cut/rough stone, brick, roof tiles/shingles, painted wood, and small metal fittings. Roof vertex colors continue to mix owner color with the underlying tile color.
- Roads: worn dirt remains textured over the existing terrain-conforming mesh; owner-colored road trim is unchanged.
- Water: the existing lake surface and static ripple geometry use water-family materials. Waves remain still and subdued; no new animation loop was added.

Terrain maps are intentionally subdued so they modulate vertex and base color rather than create dark/high-frequency overdraw. Vegetation retains its existing colored geometry. No normal map is currently used, so there is no high-frequency normal noise or added shader cost.

## Material Lab

Open **HexLand Art Studio → Materials**. The left asset list browses the complete library. The center shows a production terrain, forest, crop field, village/city, road, or lake fixture based on the selected material family. The inspector exposes applicable base tint, roughness, metalness, texture scale, rotation, X/Y offset, and texture visibility. Lighting, camera controls, A/B comparison, named local presets, PNG capture, and JSON export use the existing Art Studio workflow.

Each material's settings are isolated by stable material ID and serialized in local presets or exported JSON. These settings affect the studio's `WorldView` only; the game never passes studio overrides. No control edits game rules, saved matches, or production source files.

## Visual review and performance

Browser review target: Chrome, 1664 × 883 viewport, production `WorldView`, world seed 42851. The Material Lab and completed board were also checked at a 390 × 844 responsive viewport. The capture action explicitly renders the current scene before exporting its canvas, so captures remain valid with WebGL's normal buffer lifecycle.

The saved captures show the seeded mixed world, the mountain stone material fixture, and the 390 px mobile board view:

| View | Capture |
| --- | --- |
| Desktop, mixed 19-hex world | ![HexLand seeded desktop board](hexland-desktop-42851.png) |
| Material Lab, mountain stone | ![Mountain stone material fixture](hexland-materials-42851.png) |
| Mobile, 390 px board view | ![HexLand mobile board](hexland-mobile-42851.png) |

The review passes recorded here are:

1. **Individual materials:** inspect the selected single-hex or focused sample for scale, contrast, tiling, and map visibility.
2. **Asset integration:** inspect foliage, crop rows, mountains, clay, buildings, roads, and lake detail with the maps on their production geometry.
3. **Complete world:** inspect 19-, 37-, and 61-hex boards plus forest-heavy and developed compositions at normal board zoom.

Performance snapshots are in the companion section of [world-art-studio.md](world-art-studio.md). The renderer panel reports FPS, frame time, calls, triangles, geometries, textures, and tile count. Results are device/browser dependent; compare boards at the same viewport, seed, camera, lighting, and shadow settings. The current production Vite bundle retains its existing large-chunk advisory; the six SVG maps total about 7 KB of source.

## Known limits and next useful art work

- The first texture set uses simple repeatable grayscale color patterns rather than per-material albedo/roughness/normal map packs. Textured objects are judged with vertex color and lighting together; the pattern map is kept subtle.
- There is no triplanar projection. The mountain relief has UVs, but seams or stretching on extreme faces still need close review.
- There is no dynamic terrain blend mask yet. Natural edges are formed by the existing geometry, seeded ground patches, foliage, and softened road/shore details; gameplay hex outlines remain a separate overlay.
- Water is static by design in this pass. Reduced motion is therefore automatic; shallow and shoreline materials are available for future transitions.
- The Material Lab previews selected families on actual production fixtures; it does not offer the full list of primitive preview shapes or normal/AO/detail-map controls because the current library has no such maps.
- Texture atlases, KTX2/Basis compression, texture download splitting, and lazy loading remain future optimization options. Current SVG source size is small; browser GPU texture counts and frame timing were checked on mixed boards.
- Village/city material slots are registered and shared through the building mesh groups. Ownership tint remains readable on the tiled roofing.

No gameplay or world-generation deviations were made in this visual pass.
