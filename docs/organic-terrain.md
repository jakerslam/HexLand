# Organic terrain boundaries

## Architecture

The world graph remains the authority for terrain IDs, resources, nodes and connections. The existing versioned elevation field remains the authority for height and slope. No save migration or gameplay changes are required.

`packages/world/src/terrainInfluence.ts` supplies a deterministic presentation field. It warps world coordinates with seeded, low-frequency noise, evaluates nearby hex distance kernels, and normalizes all contributions together. This also handles three-way junctions without overlapping pairwise decals. Terrain-pair profiles adjust the width, while elevation and slope adjust local response. The field exposes logical terrain, visual weights, boundary distance, vegetation suitability, geological exposure and curvature queries.

The persistent renderer samples the field into shared-palette vertex colors and world-space UVs. The ground uses a shared material and existing painted grass detail. Mountain and clay skirts are buried near unlike terrain boundaries and their low surfaces blend into the ground pigment. The woodland lattice thins toward other terrain, with sparse trees allowed in pasture and mountain regions. Loose stones can extend into neighboring land. Crop placement uses the same field to thin at field margins and extend into adjacent pasture and forest. Existing coast contours, beach geometry, infrastructure placement and picking remain in use.

Ordinary commands do not regenerate this world-space field. Cached static terrain and decorative layers are retained across turns. Infrastructure masking continues to use the existing rendering systems. Presentation settings invalidate the affected caches when changed.

## Controls

Open Studio & tools → Art Studio → Terrain Studio. Select classic, natural, cinematic or previous under Boundary profile. Adjust rounding, width, displacement, frequency, elevation and slope response, vegetation, geology and cultivation, then press Apply. Compare previous swaps the last applied settings. Presets can be saved locally or exported and imported as JSON. Click the board to inspect logical identity, weights and geographic samples. The influence, vegetation and geology diagnostics are available alongside the elevation diagnostics.

The gameplay Terrain color transition setting controls the default blend width and the coastal color blend. At zero, organic transitions are disabled. Existing saves retain their original topology and elevation.

## Reference and provenance

- [Three.js BufferGeometry](https://threejs.org/docs/pages/BufferGeometry.html) informed the use of vertex attributes and indexed geometry. Three.js is already a dependency under the [MIT license](https://github.com/mrdoob/three.js/blob/dev/LICENSE); retain its license when distributing it.
- [Johan Andersson, Terrain Rendering in Frostbite Using Procedural Shader Splatting](https://www.realtimerendering.com/advances/s2007/Andersson-TerrainRendering(Siggraph07)-CourseNotes.pdf) informed the separation of broad terrain distribution and fine surface detail. No code or textures were copied.
- [Dorfromantik](https://store.steampowered.com/app/1455840/Dorfromantik/) provides a visual reference for connected landscapes; [Northgard](https://store.steampowered.com/app/466560/Northgard/) for broad terrain readability. These are artistic references only.
- The influence functions and placement changes are project code. This pass reuses existing HexLand materials and assets and imports no third-party art.

## Validation

Run `pnpm typecheck` and `pnpm exec tsx --test $(find packages apps -path '*/test*' -name '*.test.ts' -print)`. Tests cover deterministic normalized weights, shared-edge continuity, logical identity, finite geometry, relief color blending and crop spillover. Existing gameplay and rendering tests remain in the suite.

Run `pnpm exec tsx scripts/benchmark-terrain-influence.ts` for CPU sampling and ground construction. Three runs on this machine produced the following approximate milliseconds. Ground includes geometry and weight sampling, excluding GPU upload, vegetation and other scene initialization. The p95 is the maximum of three runs and is indicative only.

| Hexes | 10k samples p50 / p95 | Ground p50 / p95 |
| ---: | ---: | ---: |
| 19 | 41.56 / 54.22 | 72.87 / 85.67 |
| 37 | 41.65 / 49.54 | 116.05 / 117.73 |
| 61 | 44.08 / 45.27 | 183.09 / 185.59 |
| 217 | 48.94 / 52.96 | 491.55 / 492.54 |

The production Terrain Studio flagship coast was inspected at seed 42851, tilt 48°, rotation 18°, zoom 2.15. The studio reported approximately 30 FPS, 236 draw calls and 34 ms p95 during the revised scene observation. This is a brief browser observation, not a controlled GPU benchmark.

![Previous boundary profile](assets/terrain/organic-previous.png)

![Organic flagship coast](assets/terrain/organic-flagship.png)

[Flagship motion recording](assets/terrain/organic-motion.webm)

## Limitations

The visual treatment uses vertex pigment and a shared detail texture. It does not yet blend independent per-terrain normal and albedo maps. Geological spillover currently uses pigment, tapered relief skirts and loose rocks; a continuous geological mesh extending full mountain formations into neighboring terrain remains future work. The underlying elevation is piecewise linear and the existing coastline is preserved. Screenshots show the flagship comparison, with animated scene elements free to move between captures. Additional scene-by-scene visual review, mobile/GPU timing and long-running memory profiling remain outstanding.
