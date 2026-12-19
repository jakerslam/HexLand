# Next-generation world foundation

The native client is experimental. The Three.js client remains the production game. The authoritative TypeScript engine owns construction and resource accounting.

## Run the native client

Follow the build and asset-generation instructions in [the Unreal preview guide](../experiments/engine-evaluation/unreal/README-preview.md). Start the local bridge in one terminal.

```sh
bash experiments/engine-evaluation/unreal/run-bridge.sh
```

In another terminal, set `UE` to the UnrealEditor executable as described in that guide.

```sh
LAB="$PWD/experiments/engine-evaluation/unreal"
"$UE" "$LAB/HexLandLab.uproject" '/Engine/Maps/Entry?game=/Script/HexLandLab.HexLandDemoMode' -game -windowed -ResX=1280 -ResY=800 -HexLandRuntime -HexSeed=123 -HexRadius=3
```

WASD moves, mouse looks, V cycles strategic, settlement and first-person views. Click the ground near a legal target and press B for a settlement, R for a road or U for an upgrade. The bridge returns legal targets and validates commands again. Unaffected construction actors and terrain persist across responses. The world is generated at runtime from the local simulation snapshot. Supported radii are 2, 3, 4 and 8. Terrain geometry is a lightweight procedural mesh, with native collision. One simulation unit corresponds to 10 metres in this client.

Run the native integration smoke test with `-HexRuntimeTest` added to the command. It submits a settlement, road and upgrade and exits after reconciliation. The bridge's rejection and accounting smoke test is `node experiments/engine-evaluation/unreal/smoke.mjs`. The local service is intended for trusted development only.

After the preview export, run Blender with `unreal/prepare_woodland.py` and the Unreal Python commandlet with `Content/Python/import_woodland.py` to reimport woodland independently.

Generate the runtime ground and foliage materials after importing the preview assets. Run `Content/Python/create_ground_materials.py` with Unreal’s Python commandlet and `-AllowCommandletRendering`. The foliage materials enable instanced mesh usage.

For reproducible native captures run `python3 experiments/engine-evaluation/unreal/capture-runtime.py` with the bridge running, or add `-HexRuntimeCapture` and optionally `-HexRuntimeGround`. Images are written to the project's Saved directory. Generated assets are local and excluded from Git. See the preview guide for reconstruction and editor automation.

## Planet Studio

```sh
bash experiments/engine-evaluation/planet-studio/run.sh
```

Open http://127.0.0.1:4192/ . Orbit, zoom, select cells and regenerate with a seed, resolution, ocean coverage, mountain density and climate setting. Select a cell and choose Inspect region to view its axial projection and source-cell links. The studio consumes the same world package topology used by tests. Each subdivision has 10 × 4^resolution + 2 cells, twelve of which are pentagons. IDs are stable within a resolution. Shared vertices and edges are explicit. Drainage is a local downhill pointer, not a hydrological simulation.

## Rules and geography

Classic variants use the versioned `ClassicRuleDefinition` schema. The engine validates definitions and preserves the selected definition in game state. `EXTENDED_CLASSIC` demonstrates a 12-point target. Existing modes retain their defaults. Costs, production, placement and effects still use the established engine rules. Arbitrary scripts and unsupported capability combinations are rejected.

The `createRegionalView` inspection projection samples planetary cells into a bounded axial region and retains source-cell references per tile. It demonstrates geographic continuity, with independent local terrain detail.

Stable cell IDs identify geography at one resolution. Future region and settlement records should reference parent geography and retain their own IDs and coordinate systems. A local view must refer to the same authoritative entities and production state. No seamless streaming or planetary gameplay is implemented. The native settlement and strategic camera views share the same actors.

## Validation and limitations

```sh
node --import tsx --test packages/world/src/spherical.test.ts packages/engine/src/declarativeRules.test.ts
pnpm --filter @hexlands/world typecheck
pnpm --filter @hexlands/engine typecheck
```

The runtime includes instanced woodland, terrain material noise, a river surface and banks, bridge rails, directional light, Sky Atmosphere, sky light and height fog. The ocean is a plane. Native Water, PCG, Niagara, MetaSounds, navigation and advanced terrain materials require further integration and visual verification. The ground view is an inspection prototype. A polished village, bridge and detailed foliage scene remains outstanding. Lumen and virtual shadows are configured, with feature-specific validation still pending on Metal. No runtime reconnection UI or packaged native build has been verified. The [capability registry](capability-registry.json) records current ownership and limitations.

Future environmental survival could combine seasonal production, water management and resource depletion in a separate mode. It is a design direction only.


## Editor automation

Launch the editor with the preview guide’s loopback MCP flags, using port 47936. Run `node experiments/engine-evaluation/unreal/mcp-smoke.mjs` to inspect the Lumen setting, list PCG node types, inspect the open level, and create, inspect, rename and remove a temporary light. The test leaves the level unsaved. Epic’s toolsets also expose Blueprint and PCG editing. Blueprint modification, PCG graph execution, and native audio have not been validated in this slice.

## Native evidence

[Strategic view](../experiments/engine-evaluation/results/next-world/unreal-Strategic.png) · [Ground view](../experiments/engine-evaluation/results/next-world/unreal-Ground.png) · [Planet Studio](../experiments/engine-evaluation/results/next-world/planet-studio.png) · [Orbit recording](../experiments/engine-evaluation/results/next-world/planet-orbit.webm)

The orbit recording is a browser inspection capture using software rendering and is unsuitable for GPU performance comparisons. Native captures are development previews. Terrain transitions, detailed architecture, vegetation placement, physical traversal and native water need further artistic and collision validation.

## Delivery checks

Build the editor with the preview guide’s Build.sh command. Run the native smoke test and bridge smoke test above, then the TypeScript tests and type checks. Keep generated caches and proprietary engine files out of Git. Roll back the native experiment by reverting its commits. The production deployment has no dependency on it.

## Spherical Classic and coordinate contracts

New Game → Spherical world (experimental) binds supported boards to an equivalent planetary patch. Each scenario retains its canonical terrain, numbers, ports and placement graph. The engine checks cell adjacency and the incidence of every boundary and interior vertex and edge. If the bounded search finds no compatible patch it rejects the configuration. The familiar regional camera stays in use. The save contains the planet descriptor and tile-to-cell binding, so loading and replay preserve identities. Geography IDs are scoped to the planet descriptor and resolution.

The shared `GeographyGraph` adapters expose cell, edge and vertex incidence for axial and spherical worlds. `geographyRegion` explicitly returns boundary edges and `cellsWithinDistance` extracts connected patches. The existing authoritative commands continue to use canonical scenario IDs. The binding is available for all five standard modes, including the Seafarers presets and the five Explorers & Pirates scenarios. The latter use a separate expedition state and preserve their binding in replays. The player-facing expedition projection omits binding metadata to protect concealed information.

`createSphereFrame`, `globalToLocal`, `localToGlobal`, `surfaceAtLocal` and `sphereBearing` provide double-precision east/north/up coordinates in meters. The tangent projection preserves Cartesian round trips. Surface projection preserves radial elevation. Projected distances differ from great-circle distances as the region grows. Planet radius is independent of resolution and does not set character or building sizes.

The Unreal runtime accepts `-HexSphere` with `-HexRadius=2`, 3 or 4 to bind its local board to a compatible patch. Unsupported configurations return an error. It renders the familiar local board in Unreal coordinates. The coordinate helpers are not yet used for continuous native planet traversal. `-HexRuntimeTest` exercises authoritative construction through the bridge.

## Grid selection and operational limits

The implemented class-I dual icosphere uses 10 × 4^resolution + 2 cells and twelve pentagons. Shared edges and vertices are explicit. It has deterministic IDs and no hierarchical parent/child API. The current implementation allocates the full topology and coarse geography when generating a planet. Regional gameplay stores only the board and its binding. Detailed terrain is generated for the board. Higher resolutions and lazy global indexing remain future work. The tested maximum is 2,562 cells.

[H3](https://h3geo.org/docs/) is Apache 2.0 and provides hierarchical indexing and efficient neighborhood queries. Its boundary representations can include extra vertices near icosahedron faces, as described in its [terminology](https://h3geo.org/docs/library/terminology/). Adopting it would require an adapter and shared incidence validation. [S2](https://s2geometry.io/devguide/s2cell_hierarchy.html) provides a hierarchical quadrilateral grid and spatial queries. Its cell topology does not directly match hex-based placement. The dual icosphere keeps the current prototype dependency-free and exposes the incidence needed for the Classic comparison. H3 remains a candidate for large, lazy worlds.

Epic documents [large-world precision](https://dev.epicgames.com/documentation/en-us/unreal-engine/large-world-coordinates-project-conversion-guidelines-in-unreal-engine-5) and [georeferencing and origin shifts](https://dev.epicgames.com/documentation/en-us/unreal-engine/georeferencing-a-level-in-unreal-engine). Use local frames for physical gameplay and keep global coordinates in doubles. Native origin rebasing, streaming, planetary physics and navigation remain unimplemented.

## Validation and measurements

```sh
node --import tsx --test packages/world/src/spherical.test.ts packages/world/src/sphereRegion.test.ts packages/engine/src/sphericalClassic.test.ts
pnpm exec tsx experiments/engine-evaluation/planet-studio/benchmark.ts
```

The [benchmark](../experiments/engine-evaluation/results/next-world/geography-benchmark.json) records one Node run on Apple Silicon. Heap deltas include garbage collection noise. The measurements cover generation, region extraction, graph queries, pathfinding and Classic save serialization. They do not establish rendering performance. [Planet Studio](../experiments/engine-evaluation/results/next-world/planet-studio.png) and its [orbit recording](../experiments/engine-evaluation/results/next-world/planet-orbit.webm) show the optional globe inspection view.

The inspection projection can sample a cell more than once and is not a scenario-equivalence guarantee. Playable bindings use the separate strict matcher, which grows an induced patch from the scenario frontier and verifies vertex and edge incidence. The search is bounded to 96 candidate centers. Some scenarios need a finer resolution. Climate, drainage and resources are initial procedural fields. Complete climate, continent classification, per-cell lazy generation and seamless curved terrain remain outside this implementation.

## Expansion validation

The expansion binding preserves each scenario's canonical terrain, hidden information, mission rules, AI and commands. Seafarers’ Forgotten Tribe and New World use resolution 4 in the setup UI. Expedition scenarios use a resolution 4 patch centered at `s:4:42`. Existing flat games remain the default. Matching is topological and the strategic camera still presents a local board. No expansion has been converted to a continuously curved renderer.

```sh
node --import tsx --test packages/engine/src/sphericalExpansions.test.ts packages/engine/src/sphericalExpeditions.test.ts
```

The tests compare initial states and legal actions for the standard expansions, replay Cities & Knights commands, and check expedition setup, replay and hidden-information projections. Three paired Cities & Knights AI games completed with matching winners and random state for seeds 123–125.

## Layered native terrain refinement

The runtime bridge supplies shared terrain pigment, slope-aware vegetation and
sampled road heights. Unreal uses vertex colors with a native ground material
and a world-space animated water material for layered oceans. Run
`Content/Python/create_layered_ground.py` through the editor Python commandlet
to regenerate these local assets. The generated assets remain excluded from Git.

The standalone planet viewer supports snapshot comparison, cell diagnostics
and optional grid boundaries. The native runtime can enable a preset with
`-HexGeography=rollingCountryside`. Ground inspection captures are in
`experiments/engine-evaluation/results/world-refinement`. They use the same
seed and view selection procedure, with different terrain and vegetation.
These captures do not establish full standard-map migration or native PCG
or hydrological simulation.
