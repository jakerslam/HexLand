# Layered geography

Gameplay terrain remains the scenario's terrain ID. The engine generates the
scenario first, then optionally attaches a versioned physical field. Costs,
production, legal targets, connectivity and victory rules continue to use the
original scenario data. The New Game geography selector defaults to Original
terrain until the new visual presets receive artistic approval. Select a
preset to use the layered renderer. Saves retain the generated field and its
configuration. Expedition replays retain the configuration and regenerate it
from the seed. Expedition previews generate only from publicly revealed tiles.

## Generation

`packages/world/src/geographicalLayers.ts` owns `GeographyConfig`,
`geographyPreset`, validation, sampling and diagnostics. Five contiguous
meter ranges meet at sea level. Six topographies describe local relief
independently of base elevation. Seven surface weights normalize to a
mixture. Vegetation density responds to slope and constraint rules. Existing
terrain and geology remain visible in the material blend.

The generator samples low-frequency seeded spatial noise, selects compatible
bands and forms in deterministic neighborhood passes, then assigns surface
mixtures. Zero resource/form/band weights prohibit combinations. Rules can
forbid a terrain/band/form combination or multiply surface and vegetation
weights. Explicit zero topography-neighbor entries prohibit adjacent forms.
Conflicting custom constraints can fail generation. Resource-neighbor weights
are aesthetic preferences because the scenario owns the resource layout.
Prohibited resource adjacencies and large elevation jumps produce warnings.
Elevation-step weights guide transitions, and zero step weights are softened
to allow transitions required by the scenario.

Shared vertex heights and continuous world-space relief and material sampling
keep adjacent tile edges aligned. Existing mountain and clay geology remains
in use. Existing river courses can carve a continuous downhill bed without
changing crossings or gameplay. The runtime bridge accepts a preset through
`-HexGeography=mountainous` in the Unreal client. Rebuild the native editor
target after changing the C++ command-line integration.

## Studio

Run `bash experiments/engine-evaluation/planet-studio/run.sh` and open
http://127.0.0.1:4192/ . Change the seed or preset and generate. Select a globe
cell to inspect its region, or use Inspect terrain sample for a representative
coast, farmland, woodland, clay and mountain scene. The regional view uses the
production terrain mesh and pigment sampler. Drag to orbit and scroll to zoom.

The studio includes elevation, form, surface, slope, water, constraint and
boundary overlays, editable compatibility matrices, and JSON import/export.
The JSON editor exposes ranges, local relief and multi-property rules.
Generate with the same seed and configuration to reproduce results.

Planetary fields use Cartesian direction noise. Regional inspection inherits
source cell layers. Bound spherical game boards sample planetary positions
while preserving the scenario's classifications. Planet radius does not scale
local relief. The existing globe's ocean and biome distribution still owns
land/water classification.

## Validation and evidence

```sh
node --import tsx --test packages/world/src/geographicalLayers.test.ts packages/engine/src/layeredGeography.test.ts
pnpm exec tsx scripts/benchmark-layered-geography.ts
pnpm typecheck
pnpm --filter @hexlands/web build:alpha
```

[Regional sample](../experiments/engine-evaluation/results/layered-geography/region.png)
· [Topography overlay](../experiments/engine-evaluation/results/layered-geography/topography.png)
· [Desktop game](../experiments/engine-evaluation/results/layered-geography/game-desktop.png)
· [Mobile viewport](../experiments/engine-evaluation/results/layered-geography/game-mobile.png)

The captures use Chrome browser emulation. The game captures used the
balanced preset before the visual-approval default was set to Original
terrain. They do not establish physical mobile performance.

## Limits and extension points

The spherical sampler is continuous in Cartesian coordinates. A projected
regional board still uses a local interpolated height field. Independently
extracted overlapping boards can differ at their edges because scenario
classifications and neighborhood context differ. Seamless planetary streaming,
fully resolved spherical ground meshes and native Unreal visual validation
remain outstanding. Native foliage, hydrology and geological simulation
remain development areas. Surface and vegetation variation are presentation
data and do not create new authoritative resources or interactions.

Generation timing is CPU-only. Heap deltas from the benchmark are noisy and
include garbage collection. Larger spherical resolutions currently build
the topology and cell-level fields in memory. Future detail generation should
remain regional. Extend the shared field with additional independent layers
when needed.
