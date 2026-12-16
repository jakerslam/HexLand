# Canonical elevation and terrain surface

## Specification

`packages/world/src/elevation.ts` owns version 1. Elevation is independent of terrain identity, resource production and gameplay state. Terrain supplies initial defaults and bounds. A dedicated coordinate hash and smoothly interpolated value noise use the elevation seed, independently of the gameplay RNG. Neighbor defaults influence the result before it is clamped. The field is stored on the world as tile and canonical node values with its generation configuration.

| Terrain | Default | Range |
| --- | ---: | ---: |
| Lake | −1 | −3 to −1 |
| Farmland | 1 | 0 to 2 |
| Pasture | 1 | 0 to 3 |
| Forest | 2 | 0 to 3 |
| Clay | 2 | 1 to 3 |
| Desert | 1 | 0 to 3 |
| Mountain | 4 | 3 to 4 |

Sea level is zero. Ocean outside the board slopes down from the shore to −3 logical levels. Beaches are visual transitions. Lake interiors use submerged samples and shared shore vertices use sea level. Logical elevation is multiplied by `verticalScale` (default 0.14 board units per level). Coordinates follow the existing axial world frame, with X/Y on the board and Z up. Tile centers and shared canonical vertices define triangle fans. Linear barycentric interpolation gives identical height on either side of a shared edge.

## Queries and presentation

The world exports `generateElevation`, `worldElevation`, `getTileElevation`, `getNodeElevation`, `sampleTerrainHeight`, `sampleTerrainSlope`, `sampleTerrainNormal`, `getDownhillDirection`, `getConnectionElevation`, `getSurfaceDistance`, `getWaterDepth`, `getElevationDifference` and `getDirectionalSlope`. Height and distances use board units, gradients are rise/run, and angles are radians.

The renderer tessellates the existing coastal outlines and samples the field. Terrain ground, vegetation roots, crops, animals, roads and foundations use the same field. Mountain and clay art retain their separate local relief, added to the geographic surface. Buildings remain upright and use a sampled footprint height. Road geometry samples its connection. Terrain picking intersects rendered ground before falling back to the sea plane. Existing water, coastline and navigation systems remain in place.

The world reference is reused across dispatches. Rendering caches static world geometry by world reference and visual settings. Elevation is serialized with new saves. Old saves derive version 1 from their existing topology and seed on load, without consuming gameplay randomness. Classic rules and movement legality remain unchanged.

## Terrain Studio

Open Studio & tools → Art Studio → Terrain Studio. Choose a scene, edit the seed, vertical style, scale, variation, frequency, neighborhood influence and per-terrain ranges, then Apply. Compare previous and Flat reference use the same scene and camera. Save named local presets or export and import JSON configurations. Diagnostics include elevation, slope with downhill arrows, triangles, canonical vertices, normals, water depth and adjustable contours. Screenshot and Record capture the production canvas. In development, copies are saved under `docs/assets/terrain/`.

The flagship coast uses production assets, roads, settlements and ships. The flat reference disables macro elevation while retaining authored mountain and clay relief. It is a controlled comparison within the new renderer, not a screenshot of the old revision.

## Reference board and provenance

Design targets are qualitative art guidance. No reference-game assets or source code were copied.

| Reference | Principle for HexLand |
| --- | --- |
| [The Settlers: New Allies](https://www.ubisoft.com/en-us/games/the-settlers-new-allies) | Distinct terrain silhouettes and readable resource regions |
| [Tiny Glade](https://store.steampowered.com/app/2198150/Tiny_Glade/) | Grounded architecture and coherent local detail |
| [Anno 1800](https://www.ubisoft.com/en-us/game/anno/1800) | Islands and settlements read together at strategy scale |
| Northgard | Broad terrain contrast and readable highlands |
| Civilization VI | Distinct mountain silhouettes and readable strategic terrain |
| [Dorfromantik](https://store.steampowered.com/app/1455840/Dorfromantik/) | Connected tile landscapes and coherent edges |
| Foundation | Natural transitions around settlements |
| Breath of the Wild | Distinct ridgelines and broad elevation changes |

The elevation generator, interpolation and terrain integration are original project code. Existing HexLand assets are reused. [Three.js BufferGeometry documentation](https://threejs.org/docs/pages/BufferGeometry.html) and its [custom geometry guide](https://threejs.org/manual/pages/custom-buffergeometry.html) informed the indexed geometry and normal handling. No new third-party assets were imported.

## Validation

Run `pnpm typecheck` and `pnpm exec tsx --test $(find packages apps -path '*/test*' -name '*.test.ts' -print)`. Tests cover deterministic fields, independent topology, bounds, shared edges, normals, directional queries, old saves and sampled renderer geometry. Existing nautical and woodland suites also ran.

Run `pnpm exec tsx scripts/benchmark-elevation.ts` for CPU generation and height-query measurements. On this machine, ten runs produced the following results in milliseconds.

| Tiles | Generation p50 / p95 | 10,000 samples p50 / p95 |
| ---: | ---: | ---: |
| 19 | 0.48 / 1.67 | 2.06 / 4.63 |
| 37 | 0.55 / 0.84 | 2.05 / 3.01 |
| 61 | 0.96 / 1.74 | 2.31 / 2.88 |
| 217 | 3.63 / 7.44 | 2.75 / 3.60 |

Mesh-only construction, measured across five runs, produced the following results. This excludes decorative assets and GPU upload.

| Tiles | Triangles | Mesh p50 / p95 (ms) |
| ---: | ---: | ---: |
| 19 | 11,670 | 15.61 / 27.12 |
| 37 | 17,340 | 23.62 / 25.50 |
| 61 | 25,380 | 34.14 / 36.26 |
| 217 | 54,480 | 66.21 / 68.44 |

The flagship was inspected in the browser at seed 42851. After initialization, the studio reported approximately 59–63 FPS, 228–265 draw calls and frame p95 around 21–22 ms in the observed interval. Initialization caused multi-second stalls in the studio. These are brief browser observations, not a controlled GPU or mobile benchmark.

![Flat macro reference](assets/terrain/flagship-flat-reference.png)

![Elevated flagship coast](assets/terrain/flagship-elevated.png)

[Flagship motion recording](assets/terrain/flagship-motion.webm)

## Limitations and next steps

The surface is continuous in height, with piecewise linear slopes. It does not yet provide globally smooth derivatives or replace decorative mountain and clay relief with a single geological surface. Coastal visual geometry and ocean navigation retain their existing representations. Water depth queries expose the macro field, while water shading still uses the existing coastal system. Foundation support uses footprint sampling and the existing plinth rather than generated retaining walls. The studio provides a flat comparison and range controls; named style changes require Apply.

The browser comparison covers the flagship scene. Exhaustive visual comparisons of every scene, mobile and GPU timing, long-running memory profiling and detailed road/foundation visual tests remain outstanding. Capture these before increasing terrain amplitude or introducing more complex terrain editing. Future hydrology, slope costs and terrain modification can use the query API without changing Classic rules.
