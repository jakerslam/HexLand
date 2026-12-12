# HexLand Blender Asset Pipeline — Cottage Village POC

> The follow-up city and windmill implementation is documented in [City Architecture and Animated Windmill](city-windmill-asset-pipeline.md). This page records the original village POC and remains useful for cottage sourcing and scale conventions.

## Result

The first production asset is a low-poly village made from three adapted KayKit cottage instances. It is enabled in gameplay, the Art Studio, the Village & City Gallery, and the village construction ghost. The existing procedural village remains selectable in the Art Studio and Gallery, and remains the runtime fallback while the GLB loads or if loading fails. This pass changes rendering only; it does not change engine state, construction legality, settlement positions, or rules.

| Deliverable | Location |
| --- | --- |
| Editable Blender source and review scene | [`assets/blender/hexland-village-poc.blend`](../assets/blender/hexland-village-poc.blend) |
| Production GLB | [`apps/web/public/assets/buildings/hexland-village.glb`](../apps/web/public/assets/buildings/hexland-village.glb) |
| Original selected cottage and texture | [`assets/source/kaykit-medieval-hexagon-pack/`](../assets/source/kaykit-medieval-hexagon-pack/) |
| Saved source model render | [`assets/blender/hexland-village-source.png`](../assets/blender/hexland-village-source.png) |
| Saved three-cottage village render | [`assets/blender/hexland-village-final.png`](../assets/blender/hexland-village-final.png) |
| Iteration renders | [`assets/blender/hexland-village-pass1.png`](../assets/blender/hexland-village-pass1.png), [`assets/blender/hexland-village-pass2.png`](../assets/blender/hexland-village-pass2.png) |

The source render shows the untouched template. The final render shows the adapted three-home composition under the same Blender studio setup. The three cottages are arranged as two front homes and one centered behind them, with narrow gaps so the walls and eaves nearly meet. The individual cottages retain their reduced size.

![Original KayKit cottage template](../assets/blender/hexland-village-source.png)

![HexLand three-cottage village](../assets/blender/hexland-village-final.png)

## Asset research and license record

These are suitable candidates for this project's low-poly medieval direction. Licenses were checked on the source pages on 2026-12-11; verify them again if selecting a different version or individual model.

| Candidate | Useful traits | License / use | Source |
| --- | --- | --- | --- |
| KayKit Medieval Hexagon Pack 1.0 — selected | 200+ stylized hex-world assets; houses in four player colors; GLTF/FBX and a shared 1024 atlas | CC0 1.0; commercial use, modification and redistribution permitted; attribution not required | [Official pack and README](https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0) |
| KayKit Medieval Builder Pack (Legacy) | 200+ medieval buildings, walls, road pieces and props; FBX/OBJ/DAE/GLTF | CC0; commercial use, no attribution required; legacy page recommends the remastered hex pack for hex assets | [Official pack page](https://kaylousberg.itch.io/kaykit-medieval-builder-pack) |
| Quaternius Medieval Village Pack | 44 medieval buildings and props; FBX/OBJ/Blend | CC0; personal and commercial projects | [Official pack page](https://quaternius.com/packs/medievalvillage.html) |
| Quaternius Medieval Village MegaKit | 300+ modular walls, roofs, stairs, doors, windows and props; includes glTF | CC0; personal and commercial projects | [Official pack page](https://quaternius.com/packs/medievalvillagemegakit.html) |
| Kenney Fantasy Town Kit | 160 files, modular fantasy town pieces | CC0 | [Official pack page](https://kenney.nl/assets/fantasy-town-kit) |
| Poly Pizza Cottage by CreativeTrio | Individual low-poly cottage in FBX/GLTF | Public Domain (CC0); check each model because Poly Pizza has mixed licenses | [Model page](https://poly.pizza/m/YDGLLT0emC) |

The selected KayKit model best matches the existing board scale and readable, whimsical architecture. Its four baked palette variants also provide useful source reference, while a separate named roof material allows the game to tint the owner color. The original license text is retained beside the source files. KayKit CC0 does not require attribution; keeping the source and license here records provenance and makes later edits traceable.

## Blender MCP workflow

The live Blender MCP connection was verified with Blender 5.3.1 and add-on 2.3. The work used actual Blender scene inspection, GLTF import, mesh/material edits, camera and light setup, rendered review, `.blend` save, and GLB export. The add-on was in safe mode: Python scripts could import `bpy`, `bmesh`, `mathutils`, and standard-library modules, but could not access the filesystem, network, `open`, or subprocesses. Blender's import, save, render, and export operators remained available. File acquisition and repository changes therefore ran in the workspace shell; scene work ran through Blender MCP. Optional remote model libraries and generators were disabled and were not needed for this POC.

The editable file separates the hidden `00_Source_Template_CC0` collection from `10_HexLand_Village_Production`. The original mesh and its UV atlas remain intact in the source collection. The three cottages reuse that source geometry, with controlled proportions and yaw differences for a taller, wider, varied village silhouette. Cream plaster and warm timber remain on the shared source atlas; the roof faces use `HexLand_Owner_Roof`. `Village_Stepping_Stones` gives the group a small path detail.

### Export conventions

| Property | Convention used here |
| --- | --- |
| Game-space units | 1 renderer unit represents 1 meter. |
| Blender authoring axes | Z up; ground plane is XY. Cottage origins sit at ground level. |
| GLB import axes | glTF data is Y up. The renderer rotates the cloned village root by `+90°` about X to match HexLand's Z-up board. This maps positive GLB Y height to positive world Z while leaving the ground-level origin at `z=0`. Do not bake a second axis conversion into the mesh. |
| Village origin | Center of the shared footprint at ground level; align this root to the authoritative settlement node. |
| Names | `Cottage_A_CreamGable`, `Cottage_B_TallRoof`, `Cottage_C_WideDormer`, `Village_Stepping_Stones`; material names use the `HexLand_` prefix. |
| Ownership slot | `HexLand_Owner_Roof`; cloned per structure and tinted from the owning player. Do not merge it into the atlas material. |
| Other materials | `HexLand_Cottage_Plaster_Timber` and `HexLand_Village_Path_Stone`. |
| Texture | Keep the source 1024×1024 atlas embedded in GLB; do not introduce an external texture URL. |
| Geometry budget | 3,133 triangles for the current exported village: 3,033 across the cottage mesh and 100 in the stepping stones. Keep small settlements close to this budget. |
| Output | Binary glTF (`.glb`), applied object transforms, only production geometry, no camera, lights, source template or review ground. |

The adjusted village, including its front path stones, is approximately 0.546 × 0.809 × 0.397 m in game space. Individual cottages are approximately 0.25–0.30 m wide, 0.25–0.30 m deep, and 0.32–0.40 m tall. The GLB is 198,680 bytes (about 194 KiB) and embeds its texture. Keep the editable source `.blend`, original source pack, and optimized runtime GLB separate.

## Renderer integration

`packages/renderer/src/index.tsx` owns the Three.js integration. It loads the GLB once through a shared promise, caches the source scene, and clones it for each settlement. Each clone gets owner-tinted roof materials, independent opacity for construction ghosts, and a deterministic yaw derived from the world seed and node ID. The board renderer is Z-up while glTF is Y-up, so the model root uses a positive 90° X rotation: GLB positive-Y height maps to positive board-Z, with the house bases staying on the terrain. The model's yaw is applied on a separate parent group, matching the hover ghost's transform order and preventing placed villages from tipping over. Level-2 cities continue to use the existing procedural renderer; no city asset is included in this POC.

`apps/web/src/App.tsx` selects the asset for actual gameplay. `apps/web/src/ArtStudio.tsx` and `apps/web/src/BuildingGallery.tsx` expose the procedural comparison. The construction preview uses the same village GLB as gameplay. Procedural villages remain available as the fallback and side-by-side reference.

## Visual and runtime comparison

The Art Studio comparison used the same single-hex fixture, seed `42851`, camera and lighting, with a Lake tile to keep foliage from hiding the buildings. These are whole-scene renderer counters, not isolated-model counts. Values are from a warm local browser session capped at 120 FPS.

| Metric | Blender village | Procedural comparison |
| --- | ---: | ---: |
| FPS | 120 | 120 |
| Draw calls | 13 | 20 |
| Scene triangles | 3,883 | 1,494 |
| GPU geometries | 12 | 10 |
| Textures | 5 | 14 |
| Estimated texture memory | 2.01 MB | 4.26 MB |
| Initialization | 27 ms | 40 ms |

The imported village adds 2,389 triangles to this fixture, while reducing draw calls by 7 and estimated texture memory by about 2.25 MB. The new model preserves 120 FPS in this local test; this is a single development machine and not a hardware-independent benchmark. The default gameplay camera shows the player-colored roof and village silhouette; the door/window detail is most readable in the Gallery and at closer zoom.

The browser terrain sweep covered Forest, Mountain, Farmland, Clay hills, Pasture, and Lake. Forest canopies partly hide cottages, mountain relief obscures some lower walls when the center fixture is used, and tall wheat can cross the silhouette; the buildings remain visible. Clay, pasture, and lake provide the clearest read. These are terrain-contact and camera-scale art limits, not changes to placement legality or terrain geometry.

## Verification

- `pnpm --filter @hexlands/web build` passed (`tsc --noEmit` and production Vite build). Vite reports the existing advisory that the main minified JavaScript chunk is over 500 kB.
- Blender MCP import, mesh/material adjustment, renders, `.blend` save and GLB export were completed; the exported GLB was re-imported into a separate Blender scene and inspected.
- Browser Art Studio reviewed the KayKit and procedural versions on the same fixture and camera; the village was also inspected over Lake and Forest terrain.
- A browser setup-placement check confirmed the hover preview and the placed village both remain upright after the click; the tightened cluster is visible on the board. The production build uses the same exported model for the gallery, preview, and placed structure.
- Browser gameplay used the standard 19-hex game with seed `42851`, one human and three AI players. A legal center village was placed; the engine accepted the setup command, awarded its point, left the opening inventory at zero, and advanced to setup road placement.
- No changes were made to `packages/engine`, `packages/world`, `packages/ai`, or `packages/content`. No new gameplay rules were introduced.

## Reuse checklist

1. Choose an asset with an explicit commercial-use license; verify the specific model and retain its license text.
2. Preserve the original downloaded files in `assets/source/<pack>/`; never edit the only source copy.
3. Import to Blender and keep the original in a hidden source collection. Put adapted models in a separate production collection.
4. Use named material slots for owner tint and keep atlas/material texture sizes modest.
5. Set the model base and root origin before export. Apply object transforms and verify dimensions and axes with a GLB round trip.
6. Export only runtime meshes to GLB. Record triangle count, file size, material slots, texture dimensions, and origin.
7. Load via a cached renderer promise; clone materials when per-player colors or ghost opacity differ.
8. Compare against the procedural fallback under identical camera, lighting, terrain, seed and composition. Inspect both the gallery and normal gameplay scale before replacing a fallback.
