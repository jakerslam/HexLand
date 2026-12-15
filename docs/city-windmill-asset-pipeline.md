# City Architecture and Animated Windmill

## Deliverables

| Asset | Location | Size | Geometry / animation |
| --- | --- | ---: | --- |
| Editable Blender scene | [`hexland-city-windmill.blend`](../assets/blender/hexland-city-windmill.blend) | 598 KiB | Editable city groups, reusable source templates, rotor action |
| Complete city | [`hexland-city.glb`](../apps/web/public/assets/buildings/hexland-city.glb) | 573 KiB | 10,454 triangles; one 12-second rotor animation |
| Standalone windmill | [`hexland-windmill.glb`](../apps/web/public/assets/buildings/hexland-windmill.glb) | 166 KiB | 2,653 triangles; one 12-second rotor animation |
| Standalone town hall | [`hexland-town-hall.glb`](../apps/web/public/assets/buildings/hexland-town-hall.glb) | 112 KiB | 1,635 triangles |
| Standalone marketplace | [`hexland-marketplace.glb`](../apps/web/public/assets/buildings/hexland-marketplace.glb) | 169 KiB | 3,125 triangles |
| Standalone brewery | [`hexland-brewery.glb`](../apps/web/public/assets/buildings/hexland-brewery.glb) | 186 KiB | 2,992 triangles |
| Standalone furnace | [`hexland-furnace.glb`](../apps/web/public/assets/buildings/hexland-furnace.glb) | 139 KiB | 2,410 triangles |
| Structured composition | [`city-composition.json`](../assets/metadata/city-composition.json) | — | Grounded local transforms, anchor and landmark slot |

The complete city keeps its top-level hall, three residences, marketplace, windmill and street network as separate named scene nodes. The package also has standalone GLBs for the city landmarks and future decorative building previews. The town hall is scaled 50% larger than the earlier composition. The residences, marketplace and windmill have been packed more tightly around it while keeping only narrow gaps between their footprints. The city composition is about 0.89 × 0.58 m at its ground-level root, roughly 1.5 times the earlier village footprint.

![Blender city and windmill review](../assets/blender/hexland-city-windmill-review.png)

![Village beside the larger city composition](../assets/blender/hexland-village-city-comparison.png)

![Seed 42851 board with two cities and three villages](../assets/screenshots/hexland-city-board-seed-42851.png)

![Live AI game after Oak's round-four city upgrade](../assets/screenshots/hexland-live-ai-city-seed-42851-round-4.png)

## Sources and license

The city and windmill use Kay Lousberg's existing KayKit Medieval Hexagon Pack 1.0, CC0 1.0 Universal. The [publisher listing](https://kaylousberg.itch.io/kaykit-medieval-hexagon) allows personal and commercial use without attribution; the creator asks users not to resell unmodified copies or claim the originals as their own. HexLand keeps source models unchanged and records the adaptations and attribution. The blue source templates are kept unchanged in [`assets/source/kaykit-medieval-hexagon-pack/gltf/buildings/blue`](../assets/source/kaykit-medieval-hexagon-pack/gltf/buildings/blue): windmill, church, market, tavern, blacksmith, their buffer files and the shared atlas. The original cottage source remains in `buildings/red`. A copy of the license text and source URLs are recorded in that directory's README and license files.

| HexLand asset | Source template | Adaptation |
| --- | --- | --- |
| Town hall | `building_church_blue.gltf` | Civic silhouette; removed church cross; retained front clock; owner-tint roof |
| Marketplace | `building_market_blue.gltf` | Reused with its authored timber, canopy and roof materials |
| Brewery | `building_tavern_blue.gltf` | Standalone reusable decorative building |
| Furnace | `building_blacksmith_blue.gltf` | Standalone reusable decorative building |
| Windmill | `building_windmill_blue.gltf` | Reused tower, roof and four-sail rotor; named rotor pivot; owner-tint roof |
| Residences | Adapted cottage mesh from the village source | Three scaled instances with their existing plaster, timber and tintable roof materials |

No asset was purchased. City visual work does not add rules or economic effects. The planned hall, marketplace, mill, brewery and furnace functions remain future ideas; they are not playable mechanics.

## Composition and export conventions

The city root is at `[0, 0, 0]`, the canonical settlement anchor. The JSON file records each component's Blender-local position, rotation and scale. The windmill occupies the `city-landmark` slot so a later decorative sawmill, barn or dock can replace it without redesigning the rest of the cluster. Current runtime rendering uses the authored GLB hierarchy; the JSON is the editable placement manifest for further composition work.

Blender authors the models Z-up on an XY ground plane. GLB uses glTF's Y-up convention; the renderer rotates the clone root +90° about X. Do not bake a second axis conversion into the source mesh. `HexLand_Owner_Roof` is cloned per player and colored from the owning player's color. Plaster, stone, timber, sails, barrels and street surfaces retain their authored materials.

The town hall is the primary silhouette; three taller cottage homes, the marketplace and windmill are arranged around short streets. The city cottages are scaled 30% taller while keeping their original footprints, so they read as larger buildings without overlapping roofs or duplicate chimneys. The embedded city windmill is scaled to 2× its previous size for a clearer landmark silhouette. No circular base is exported. The Blender scene keeps source templates in a separate hidden collection and keeps the city composition editable rather than joining it into one mesh.

## Windmill animation

The rotor is a separate mesh node named `Windmill_Rotor`, parented into the windmill roof hierarchy at the sail axle. Its Blender action is `Windmill_Rotation_12s`; frames 1 and 289 span 12 seconds at 24 FPS with linear interpolation and a cyclic action. The exported GLBs have a single animation channel named `Windmill_Rotation_12s` and the same rotor node name.

Three.js loads and caches the city model and its clip. The renderer runs the clip for completed cities and the gallery's individual windmill preview; if a clip is absent, it falls back to rotating the named rotor node. Animation is presentation-only, does not touch game state or production, can be paused in the gallery, respects `prefers-reduced-motion`, and skips windmills outside the camera frustum.

## Gallery and gameplay integration

The Village & City Gallery inspects village, full city, comparison, several settlements, windmill, hall, marketplace, brewery and furnace. It offers owner colors, terrain, seed, camera rotation/tilt, zoom, four lighting presets, wireframe inspection, animation pause and live frame/draw/triangle/geometry/texture/timing counters. Individual windmill, brewery and furnace previews load the standalone GLBs rather than relying on optional hidden nodes in the complete city file. The gallery reserves canvas space beside the desktop inspector and above the mobile control drawer, and `Save board PNG` captures the active renderer canvas with the selected layout and seed in its filename. The same capture is available in AI spectator mode for saving an actual match board.

Level-2 settlements in gameplay use the same complete city GLB as the upgrade ghost. The renderer keeps the canonical node position, owner tint and deterministic parent yaw. It does not change roads, settlement legality, production, resource costs or city rules. The existing procedural city remains as a fallback while GLBs load or if asset loading fails.

## Verification

- Blender MCP was used for source inspection, object and material edits, the city composition, separate rotor animation, renders, `.blend` saving, GLB export and scene hierarchy inspection. Safe mode allowed Blender data and operators but blocked filesystem and network access from Blender scripts; source acquisition and export validation ran from the workspace.
- The Blender hierarchy confirms the windmill rotor is separate, the city root is at ground-level origin, and the local composition bounds are about 0.85 × 0.64 m.
- GLB metadata inspection confirmed the complete city and standalone windmill each expose `Windmill_Rotation_12s` with one animation channel targeting `Windmill_Rotor`.
- `pnpm -r typecheck` and `pnpm build` pass. The existing Vite bundle-size advisory remains (about 989 kB minified).
- Manual Chrome review verified the village/city comparison, complete city, standalone windmill and brewery previews, animation pause/resume, all four owner-color choices, and the `Several settlements` board fixture on seed 42851. The multi-settlement fixture renders two cities and three villages. After the gallery layout reserved visible canvas space next to its inspector, the entire terrain board remained in view.
- Stable browser stats for the multi-settlement board were 120 FPS, 163 draw calls, 258,913 triangles, 140 GPU geometries, 19 textures, 2.40 ms render p95 and 0.100 ms animation-update p95. A single-city preview measured 120 FPS, 81 draw calls, 80,696 triangles, 3.90 ms render p95 and 0.100 ms animation-update p95. These counters include the terrain board and all visible scene objects, not just city assets; they are local-browser measurements rather than cross-device benchmarks.
- Historical gameplay verification used the pre-Catan HexLand economy, where a city cost 3 ore, 2 wheat and 1 water. Classic Catan v1 removes the water cost and requires vertex sites; this asset test is not a current-rules reference. The renderer capture remains useful for comparing the city model: [`hexland-live-ai-city-seed-42851-round-4.png`](../assets/screenshots/hexland-live-ai-city-seed-42851-round-4.png).
- The gallery's `Save board PNG` control captured a developed seed 42851 board with two cities and three villages at [`hexland-city-board-seed-42851.png`](../assets/screenshots/hexland-city-board-seed-42851.png). This is a gallery fixture; the live-match image above documents the separate gameplay upgrade.
- `pnpm --filter @hexlands/simulator test` passes all 23 regression tests.

## Limits

- Brewery and furnace remain decorative assets; no economy, trade capacity, population or processing rules were added.
- Only the windmill landmark is implemented. Terrain-specific landmark variants are reserved for later work.
- The current composition manifest describes the Blender-authored placement; the renderer still consumes the exported city GLB rather than composing its meshes from the manifest at runtime.
- Performance values are from the local browser and are not a cross-device benchmark.
