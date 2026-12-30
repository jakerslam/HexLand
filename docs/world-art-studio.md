# HexLand World Art and Art Studio

## Studio Playbook — Progressive Visual Development

Progressive Visual Development (PVD) is the standing method for visual work. The eight disciplines can advance independently. Their numbering describes scope, not a required sequence.

| Discipline | Review focus |
| --- | --- |
| 0 · Geographic integrity | Terrain, topology, coastlines, placement and contact |
| 1 · Form and geometry | Silhouettes, proportions and readable shapes |
| 2 · Surface and materials | Color, texture, roughness and material response |
| 3 · Population and environmental composition | Density, spacing and relationships between objects |
| 4 · Illumination | Sun, ambient light, shadows and contact shading |
| 5 · Atmosphere | Fog, clouds, weather and depth |
| 6 · Environmental life and animation | Motion, timing, wildlife and wind |
| 7 · Presentation and post-processing | Camera, framing, effects and strategic readability |

For each substantial pass, identify the primary discipline and inspect its dependencies. Capture a reproducible baseline, then record an artistic target from concept art, paintovers or professional references. Review existing assets and tools for reuse before creating new ones.

Implement one focused change. Capture the result with the same seed, camera, viewport and environmental settings. Compare the images and motion independently, record performance and development effort, and review additional representative scenes. Use effect toggles for controlled comparisons where practical.

Retain approved checkpoints and record evidence and limitations in the [quality registry](graphical-quality-registry.md). Keep experiments opt-in until creative approval. Ship approved results through the existing release process. Favor improvements that preserve gameplay, strategic readability and temporal stability at a reasonable rendering and development cost.

## Scope

This pass improves the miniature-world presentation, building and road integration, camera defaults, and internal art iteration tools. It does not change the game engine, world generation rules, construction legality, resource production, or other gameplay behavior.

## Renderer structure

The implementation stays within the existing renderer layout:

- `terrain/{forest,mountain,farmland,clay,pasture,lake}` owns terrain compositions and meshes.
- `terrain/buildings/buildingGeometry.ts` builds the reusable cottage, village, and city models.
- `roadGeometry.ts` builds dirt surfaces, narrow owner trim, worn tracks, and shared junction pads.
- `terrain/terrainPlacement.ts` samples deterministic relief for infrastructure and building placement.
- `visualConfiguration.ts` stores shared camera, lighting, and road presentation defaults.
- `index.tsx` assembles the production scene, camera, overlays, placement ghosts, and screen-space picking projections.
- `apps/web/src/ArtStudio.tsx` and `art-studio.css` provide a three-panel development workspace using the production `WorldView` renderer.

## Terrain and mountain placement

Buildings and roads sample the same deterministic mountain and clay height functions used by the visible terrain meshes. Building foundations sample the center and two rings under the model footprint, tuck the stone plinth into the local high point, and preserve the geographic node as the model's horizontal anchor.

Mountain peak composition is independent of settlements and roads. Roads follow sampled relief with a small render lift to avoid z-fighting; the mountain mesh is no longer faded or partitioned along roads. Loose stones and low environmental details can be omitted where a building or road physically occupies space, but the mountain silhouette remains intact.

Forest clearances use a seed-oriented ellipse sized for the house footprint and tree crowns. Farm rows, pasture animals, lake ripples, and clay rubble likewise clear the building footprint. These are visual placements only. No tile, deposit, graph, or resource state is modified.

## Art Studio

Open **HexLand Art Studio** from the main menu. The left panel selects categories and assets, the viewport runs the production renderer, and the inspector controls seed, terrain site, camera, lighting, environmental density, and overlays. The top toolbar saves and loads named local presets, toggles an A/B reference, captures the current preview, and exports JSON configuration.

Supported categories are Terrain, Vegetation, Environment, Architecture, Infrastructure, Materials, Lighting, and World composition. Site terrain can be selected for architecture and road fixtures. Board composition supports single, paired, mixed 19, standard 19, 37, 61, and developed-network scenes. Multi-hex world-composition fixtures can use balanced, forest-heavy, and farmland-heavy distributions. Fixture state is separate from saved matches.

The default gameplay camera is a modest 24-degree tilt and 18-degree orbit. Studio compositions select a board-specific starting zoom and keep manual tilt, orbit, pan, and zoom controls available. Reset restores the current composition's default studio zoom.

## Browser review and performance

The renderer and Material Lab were reviewed in Chrome at a 1664 × 883 viewport and in a 390 × 844 responsive mobile viewport. Seed 42851 was used for the board fixtures. Current live renderer readings:

| Preview | FPS | Frame time | Draw calls | Triangles | GPU geometries | Textures |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mixed terrain · 19 hexes | 120 | 8.3 ms | 116 | 189,107 | 115 | 16 |
| Board · 37 hexes | 120 | 8.3 ms | 234 | 388,659 | 201 | 26 |
| Board · 61 hexes | 120 | 8.3 ms | 334 | 656,060 | 299 | 26 |
| Developed network · 19 hexes | 110 | 9.1 ms | 146 | 188,909 | 125 | 26 |
| Forest-heavy · 19 hexes | 120 | 8.3 ms | 115 | 140,292 | 115 | 14 |

The renderer stayed at or near the browser's 120 FPS cap in the tested compositions. The 61-hex board increased draw calls and triangles as expected, while its texture count stayed at 26. Measurements are local Chrome readings and will vary with hardware and browser conditions.

Saved browser captures are maintained in [material-library.md](material-library.md): 19-hex desktop, mountain stone material fixture, and 390 px mobile board view.

The actual seeded game rendered with production indicators and the construction HUD. A setup road preview was hovered on a canonical interior connection; the developer inspector displayed its connection identifier, and clicking the same visible target placed that road and advanced the setup turn. A separate live-game placement showed a village seated against the terrain without cutting a mountain mesh. The browser console warning caused by converting already non-indexed sheep geometry was fixed by checking the source geometry index before conversion.

## Verification

Renderer and web TypeScript checks passed. The web production Vite build passed (866.96 kB JavaScript output, 236.24 kB gzip; Vite reports the existing 500 kB chunk-size advisory). Chrome review covered the Art Studio mountain, mountain-road, and material fixtures; mixed terrain; 19-, 37-, and 61-hex boards; a developed network; and forest-heavy terrain. The responsive Material Lab and board view were checked at 390 × 844. The user-facing PNG captures are in `docs/`. No simulation rules, player economy, world-generation logic, or construction legality changed in the material pass.
