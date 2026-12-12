# HexLand Artistic Refinement and Rendering Review

## Scope

This pass refines rendering, materials, lighting, terrain color, architecture contrast, camera framing, and the Art Studio. It does not modify the authoritative engine, world topology, terrain classification, resource economy, construction rules, AI behavior, or victory conditions.

## Confirmed causes and corrections

### Dark, muddy materials

The dark appearance came from compounded presentation layers: grayscale texture detail, material tint, and per-vertex/instance colors were all multiplying together. The extra multiplication pushed colors toward brown or gray, particularly on forest and farmland. I did not find evidence that a color-space conversion bug was the primary cause. The material registry now exposes `textureInfluence`, saturation, and brightness so texture detail blends toward the intended surface color instead of repeatedly tinting it. Terrain palettes and owner colors were also brightened. Lighting was rebalanced to use a bright hemisphere fill with a controlled directional key and softer shadows rather than compensating with extreme light intensity.

### Triangular surface patches

Clay's base surface assigned visibly different colors to adjacent triangles, making an arbitrary triangulation look like terrain damage. Clay now interpolates continuous palette variation across the surface and no longer receives the hard shadow treatment that produced extra triangular patches. Pasture shading artifacts came from the broad terrain base receiving coarse shadows from many sheep. The base no longer receives those shadows; subtle instanced contact ovals ground the sheep instead. Crop and sheep meshes do not cast raster shadows, which also reduces dark patches in those densely repeated details.

## Visual changes

| Area | Refinement |
| --- | --- |
| Forest | Richer greens and brighter canopy/floor variation while retaining dark interior foliage and dense clusters. |
| Farmland | Warmer golden crop heads, lighter soil palette, and building-footprint-shaped clearings so fields no longer have oversized bald patches. |
| Mountain | Cooler, lighter gray rock palette while preserving the existing dimensional geometry and facets. |
| Clay | Continuous warm terracotta ground variation; this follow-up adds rounded, softened ledges and increases the actual clay height field. Loose gravel and quarry details remain. |
| Pasture | Fresher greens, brighter flowers, and soft contact shadows beneath sheep. |
| Water | Stronger blue-to-turquoise depth palette and more numerous, irregular ripples. |
| Buildings | Cream plaster, stronger owner-color roof treatment, lower texture influence, and subtle under-foundation contact shadows make the cottage clusters easier to read. Villages remain three cottages; cities remain four larger buildings. |
| Roads and junctions | Wider warm dirt lanes, thicker saturated owner-color edge rails, and larger shared junction pads improve connection readability. Road meshes stay flat and cast no shadows. |
| Contact shadows | Low-opacity instanced contact shapes ground trees, sheep, forest/clay/mountain rocks, and building foundations without a hard ring. |
| Boundaries | Tighter tile spacing and thinner, softer dark outlines preserve the optional geographic grid while reducing the disconnected look. |
| Background | A soft blue atmospheric gradient continues to distinguish the playable lakes from the surrounding non-playable backdrop. |

The default gameplay preset is bright daylight. The Art Studio also exposes soft neutral daylight, warm afternoon, and material inspection presets. These are presentation presets only; no day/night mechanic was added. Normal-map and ambient-occlusion controls are not exposed because the production materials do not currently use those maps. The Material Lab controls actual base color, saturation, brightness, texture influence, roughness, metalness, scale, rotation, offsets, and repeat. PNG capture was changed to a Blob-backed download; see the capture note below.

## Camera and responsive board fit

Camera fitting now projects the board's actual outer geometry and elevation into the viewport before selecting a framing scale. HUD-reserved space is accounted for, and an intentional manual pan or zoom is retained until reset. Portrait fitting places the map clear of the player/context cards, while camera controls sit above the mobile construction panel. The initial setup instruction dismisses after 1.8 seconds so it cannot remain over a board marker.

Chrome gameplay review used seed `42851`. The full standard board remained visible at each tested viewport:

| Viewport | Result |
| --- | --- |
| 1440 × 900 | Board centered, no terrain cropped, side cards clear of the map. |
| 1280 × 720 | Board fits within the shorter viewport. |
| 1920 × 1080 | Board fits with comfortable margins. |
| 768 × 1024 tablet portrait | Board fits between the top HUD and lower action panel; context/economy panels are placed clear of it. |
| 390 × 844 mobile portrait | Board fits at a useful scale; construction card, toolbar, and camera controls remain accessible. |

An actual setup village was hovered and placed at the same visible location in the browser; the game reported “Village placed.” and advanced to road setup. The renderer still uses the same canonical spatial picking identifiers. This art pass did not change picking rules.

## Rendering performance

Warm local Chrome readings after the changes:

| Composition | FPS | Frame time | CPU P95 | Draw calls | Triangles | Geometries | Textures | Texture memory estimate | Init |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mixed terrain · 19 hexes | 120 | 8.3 ms | 1.6 ms | 118 | 207,913 | 117 | 17 | 3.76 MB | 312 ms |
| Board · 37 hexes | 118 | 8.5 ms | 1.9 ms | 197 | 427,026 | 196 | 17 | 3.76 MB | 389 ms |
| Board · 61 hexes | 118 | 8.5 ms | 2.5 ms | 299 | 708,789 | 298 | 17 | 3.76 MB | 610 ms |
| Developed network · 19 hexes | 119 | 8.4 ms | 4.5 ms | 148 | 218,567 | 127 | 27 | 6.26 MB | 259 ms |

The existing `docs/world-art-studio.md` contains the prior readings. Compared to that local baseline, the standard 37- and 61-hex fixtures use fewer draw calls and fewer textures, with roughly 9–10% more triangles. The developed network is about 16% higher in triangles and has two additional geometries and one additional texture. All compositions stayed around 118–120 FPS, the browser's cap. These are local warm-session readings, not a hardware-independent benchmark; the old baseline did not record CPU P95, texture memory, or initialization time. The architecture, road, shadow, and clay-relief follow-up should be benchmarked again before merging because it adds instanced contact geometry and a denser clay surface.

## Visual assessment

Internal weighted assessment (0–10; weights follow the art brief):

| Criterion | Weight | Score | Notes |
| --- | ---: | ---: | --- |
| Artistic cohesion | 20% | 7.5 | Terrain now shares a sunny palette, though asset styles still vary slightly. |
| Color and lighting | 20% | 8.0 | Farmland reads golden, forest green, and water blue at gameplay scale. |
| Terrain readability | 15% | 8.0 | Dark tile edges are legible and resource colors remain distinct at full-board zoom. |
| Environmental character | 15% | 7.0 | Clusters and surface details add character; some repeated details remain visible. |
| Material quality | 10% | 7.0 | Color response is more controlled; the close-up mountains still have a somewhat polished sheen. |
| Architectural readability | 10% | 7.0 | Wall/roof contrast is stronger; more in-game city samples would improve confidence. |
| Camera composition | 5% | 9.0 | Full board fit verified at desktop, tablet, and mobile portrait sizes. |
| Rendering performance | 5% | 8.0 | FPS stayed near the cap; larger boards add expected geometry and triangles. |

**Weighted score: 7.6 / 10.** This is an internal art review, not an objective commercial-quality measure.

Remaining art work: mountain facets can still look slightly shiny in close inspection, clay gravel repeats at close zoom, and more varied city examples should be reviewed in a developed game. Those are follow-up polish items; the art pass did not introduce new simulation behavior.

## Follow-up after the screenshot review

The user rated the brighter terrain iteration 7.5/10 as a miniature strategy board (up from 6.5/10) and identified cottages, road artwork, environmental contact, and clay relief as the next priorities. This focused follow-up acts on those notes without reopening the terrain texture pass:

- Roof color now stays close to the player's saturated color, with a small warm roof variation; walls are light cream plaster and architecture textures have lower influence.
- Villages remain clusters of three cottages. Cities use a civic hall plus three larger cottages. The farmland clearing masks were updated to fit those footprints.
- Road width, owner rails, and junction pads were increased for board-scale readability. Roads remain flat and unshadowed.
- Low-opacity contact shadows were added beneath building foundations, forest trees/rocks, clay rubble, and mountain boulders. Pasture sheep already use soft contact ovals.
- Clay hills are now rounder, higher, and smoothly terraced. This follow-up changes actual clay model dimensions through `clayHeightAt`; the previous palette pass did not.
- Hex surfaces nearly meet (`.998` scale), and the default dark outline is thinner and softer. The grid visibility control remains available.

The new settings were visually reviewed in the live building and clay galleries, then in a seeded gameplay setup with an actual village and setup road placed. This follow-up has not received a separate numeric art score yet.

## Captures

Existing captures in `docs/` are pre-pass references, not screenshots of this revised version: [desktop baseline](hexland-desktop-42851.png), [material baseline](hexland-materials-42851.png), and [mobile baseline](hexland-mobile-42851.png). The local browser was reviewed live at the viewports above, but the browser harness did not surface the Art Studio PNG download event, so this pass does not claim that fresh before/after PNG files were saved. The capture action now uses a Blob-backed download and can be retried directly in the app.

## Verification

- Chrome browser playtesting covered the listed responsive sizes, the seeded mixed-terrain gameplay board, the default setup overlay, and a successful village placement.
- Art Studio inspection covered mixed 19-hex, 37-hex, 61-hex, and developed-network compositions; daylight, soft daylight, and warm-afternoon lighting; and live Material Lab controls.
- The simulator's existing stabilization regression suite passed 23/23 after the architecture/road/clay follow-up. No simulation files were changed.
- Renderer/web TypeScript checks and a production Vite build passed after the follow-up; Vite continues to report the existing >500 kB JavaScript chunk advisory.
- No authoritative game state, resource values, topology, or interaction legality was modified.
