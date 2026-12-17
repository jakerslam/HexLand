# HexLand art bible

## Direction

A handcrafted miniature fantasy civilization viewed from a readable strategy camera. Use broad, warm color masses, softened angular silhouettes and small tactile details. Keep player ownership legible through roof and road accents. Avoid photorealistic scans and excessively glossy surfaces.

| Subject | Direction |
| --- | --- |
| Terrain | Continuous rolling ground, broad valleys and connected foothills. Preserve geographic boundaries in the engine while allowing organic visual transitions. |
| Forest | Layer conifers and broadleaf crowns over a varied forest floor. Keep trunks grounded and silhouettes distinct. |
| Stone and clay | Matte, layered rock faces, warm exposed earth and small debris at the base. Avoid floating rocks and repeated identical peaks. |
| Agriculture | Dense warm crop rows, soft motion and visible paths. Keep the field readable from the board camera. |
| Buildings | Cream plaster, timber, warm stone and saturated roof accents. Villages are compact cottage groups; cities have larger focal architecture. Ground foundations on the shared elevation field. |
| People | Standard inhabitants use compact occupational silhouettes. Significant heroes, leaders and bosses use distinctive accessories and measured strategic exaggeration. Decorative actors never determine resource accounting. |
| Water | Blue offshore, turquoise shallows and sand at the coast. Shared waves and restrained foam and reflections. |
| Light | Warm directional sunlight, cool ambient fill, soft contact shadows. Dynamic daylight is the default. Night lighting must preserve strategic readability. |
| Interface | Illustrated resources, compact opaque controls and consistent quantity typography. Never let decoration obscure legal targets. |
| Motion | Smooth acceleration and easing, stable identities, bounded effects and reduced-motion alternatives. |
| Budget | Prefer shared materials, instancing and bounded pools. Profile the production scene before increasing detail. |

Character proportions, scale ratios, asset conventions and the current audit are documented in [Character architecture](character-architecture.md).

## Reference study

Use references for principles only. The Settlers: New Allies informs readable architecture, Tiny Glade soft material contact, Anno 1800 coherent settlement composition, Foundation varied organic settlement silhouettes, Clash of Clans compact strategic readability, Dorfromantik calm terrain colors, Northgard biome separation, Sea of Thieves readable stylized water and Endless Legend distinctive shape language. Existing reference links and material notes are in [the material library](material-library.md) and [world environment](world-environment.md). No proprietary assets are approved for reuse.

## Production asset catalog

Triangle counts below are unique GLB mesh primitive triangle counts, before runtime instancing. Source collections and editing notes are linked in the pipeline documents. Approval applies to the stated use, subject to camera-scale review.

| Asset | Source and license | Runtime / editable source | Triangles | Materials / images | Status |
| --- | --- | --- | ---: | --- | --- |
| Village | KayKit Medieval Hexagon, CC0 | `assets/buildings/hexland-village.glb` / `assets/blender/hexland-village-poc.blend` | 3,133 | 3 / 1 | Gameplay, owner roof tint |
| City | KayKit adaptation, CC0 | `assets/buildings/hexland-city.glb` / `assets/blender/hexland-city-windmill.blend` | 10,454 | 7 / 1 | Gameplay, animated windmill |
| Windmill | KayKit adaptation, CC0 | `assets/buildings/hexland-windmill.glb` / city Blender source | 2,653 | 2 / 1 | City component and inspection |
| Town hall | KayKit adaptation, CC0 | `assets/buildings/hexland-town-hall.glb` / city Blender source | 1,635 | 3 / 1 | Inspection and city composition |
| Marketplace | KayKit adaptation, CC0 | `assets/buildings/hexland-marketplace.glb` / city Blender source | 3,125 | 2 / 1 | Inspection |
| Brewery | KayKit adaptation, CC0 | `assets/buildings/hexland-brewery.glb` / city Blender source | 2,992 | 1 / 1 | Inspection |
| Furnace | KayKit adaptation, CC0 | `assets/buildings/hexland-furnace.glb` / city Blender source | 2,410 | 1 / 1 | Inspection |
| Port dock | See [dock provenance](port-dock-asset.md) | `assets/docks/hexland-port-dock.glb` / `assets/blender/hexland-port-dock.blend` | 2,821 | 2 / 0 | Port presentation |
| Sailing ship | Quaternius, CC0 | `assets/ships/hexland-sail-ship.glb` / `assets/blender/hexland-sail-ship.blend` | 3,938 | 5 / 0 | Port and decorative vessels |

Runtime paths are relative to `apps/web/public`. Building source and license details are in [village](blender-asset-pipeline.md) and [city](city-windmill-asset-pipeline.md); ship credit is in `apps/web/public/assets/ships/ASSET-CREDIT.txt`. KayKit forest source and license are retained under `assets/source`. Procedural terrain, crop and material maps are original project work. Review tall foliage occlusion, close-up building contact and city triangle cost before approving larger instances.

### Construction timber stack

Original HexLand Blender asset, authored procedurally by [the timber script](../scripts/blender/prepare-construction-timber.py). Editable source is `assets/blender/hexland-construction-timber.blend` and the runtime export is `apps/web/public/assets/environment/construction-timber.glb`. The ground reference is Z=0 in Blender, with the long axis along X. Export uses glTF Y-up. Material groups are joined for low draw-call cost and the source can be regenerated with Blender in background mode. Used as temporary construction dressing.

### Workers and cargo

The original articulated worker uses a broad hat, ochre tunic, leather belt and indigo trousers. Its local forward axis is +X. Named arm and leg pivots support walking, carrying and working poses. The editable source is `assets/blender/hexland-worker.blend`, regenerated by [the worker script](../scripts/blender/prepare-worker.py). The runtime export is `apps/web/public/assets/environment/worker.glb` with 580 triangles and six materials.

The six original cargo props are grouped by resource in `assets/blender/hexland-worker-cargo.blend`. [The cargo script](../scripts/blender/prepare-worker-cargo.py) exports `apps/web/public/assets/environment/worker-cargo.glb` with 1,196 triangles and ten materials across all props. Workers share geometry and materials, with a procedural fallback while loading. The Environment Lab can preview resource workers and construction. A [runtime close-up](assets/environment/worker-cargo-inspection.png) shows the carrying pose and six props.

### Resource worksites

Original miniature timber stacks, timber-framed mine mouths and drying bricks are in `assets/blender/hexland-resource-worksites.blend`. [The worksite script](../scripts/blender/prepare-resource-worksites.py) exports the 728-triangle, six-material `apps/web/public/assets/environment/resource-worksites.glb`. These temporary event visuals share the resource worker system. They carry no gameplay cost or persistent simulation state.

### Night windows

Warm window panels are generated from raycasts against the authored cottage and city meshes. The [Blender extraction script](../scripts/blender/extract-window-panels.py) records surface-aligned panel axes. Runtime panels share two geometries and one material and fade with the world clock. They do not cast real lights. Use the Environment Lab world-clock lighting source to inspect day and night.

### Strategic building detail

Village and city meshes use meshoptimizer-generated index subsets below zoom 1.0 and restore full geometry above 1.3. Original vertex attributes, materials, transforms and animation tracks remain shared. Regenerate with `node scripts/generate-asset-lods.mjs`. The build tool is meshoptimizer 0.18.1, MIT licensed. The original meshes and their licenses remain unchanged.

### Reference study notes

| Reference | Principle applied in HexLand |
| --- | --- |
| [The Settlers: New Allies](https://news.ubisoft.com/en-us/article/54IHIBPSLbTyrtzQchvDQj/the-settlers-new-allies-out-now-on-pc) | Make resource movement visible with bounded worker and cargo animations. |
| [Tiny Glade](https://store.steampowered.com/app/2198150/) | Use procedural details to connect structures to their surroundings. |
| [Anno 1800](https://www.ubisoft.com/en-us/game/anno/1800) | Compose ports, production and transport as readable activity. |
| [Foundation](https://www.polymorph.games/en/) | Follow terrain with roads and foundations while retaining canonical gameplay topology. |
| [Clash of Clans](https://supercell.com/en/games/clashofclans/blog/news/weve-revamped-the-clash-of-clans-user-interface/) | Keep building choices and upgrade confirmation close to the board. |
| [Dorfromantik](https://www.toukana.com/dorfromantik/presskit) | Preserve coherent terrain regions across tile edges. |
| [Northgard](https://store.steampowered.com/app/466560/Northgard/) | Distinguish resource regions and keep strategic information legible. |
| [Sea of Thieves](https://www.seaofthieves.com/) | Use directional sailing motion and restrained wakes for maritime readability. |
| [Endless Legend](https://store.amplitude-studios.com/en/endless/endless-legend/endless-legend-definitive-edition) | Give regions distinctive silhouettes and color identities. |

These are design interpretations of public reference material. No proprietary assets or code are reused.

### Harbor cargo

Dockside crates, banded barrels and ship cargo are original shared procedural meshes. The [harbor review](assets/environment/harbor-cargo-review.png) shows the production harbor fixture. Cargo is decorative and does not alter trade timing or inventory.
