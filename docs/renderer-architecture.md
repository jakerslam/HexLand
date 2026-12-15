# Renderer lifecycle and performance notes

## Current ownership

`WorldView` owns a single renderer effect for a loaded world. The effect owns the Three.js scene, orthographic camera, WebGL renderer, frame loop, resize observer, pointer and keyboard listeners, lighting, ocean instances, labels, previews, and animation state. React supplies the latest game state and interaction mode through refs. Ordinary state and mode changes call the live reconciliation callback; they do not tear down the scene.

Roads and structures are reconciled through `EntityRegistry`, keyed by canonical connection and node IDs. A matching signature retains the existing object. New objects are attached individually, upgrades replace the affected building, and removals detach their object. Road meshes use shared road materials and cached asset clones. Entity-local cleanup leaves shared asset resources alone. Robber movement and construction landing animations are registered with the existing frame loop.

## World-space hint pulses

`WorldView` accepts `hintPulses`, a list of ground-plane ring pulses managed in the Three.js scene. Each pulse has a stable `id`, an `anchor`, and optional `radius`, `color`, and `periodMs` values. Anchors can target a world position, tile, node, structure, road connection, or the robber. The renderer resolves geographic anchors against the current board and terrain height, so the pulse remains attached through zoom, pan, camera rotation, and robber movement. This draws in board X/Y coordinates with Z elevation; it is separate from the CSS pulses used for interface buttons.

The robber selection hint is the first use. To highlight another location or piece, pass a pulse such as `{ id: 'selected-village', anchor: { type: 'structure', nodeId }, radius: 0.42, color: '#ffe36c' }` to `WorldView`. Use `type: 'position'` with explicit `x`, `y`, and optional `z` for an arbitrary world-space target.

## Board motion directions and moving models

`WORLD_MOTION_DIRECTIONS` defines independent sun and wind angles on the board plane: degrees measured from +X toward +Y. Directional sunlight comes from the sun vector, so cast shadows fall away from it. Ocean surface bands and white ripple lines travel along the wind vector; their lines lie perpendicular to that travel direction. Defaults are sun 315° and wind 28°.

Use `createForwardMotionAgent` and `advanceForwardMotionAgent` for renderer-only wandering models. The helper exposes a board-plane heading in radians (0 points along +X), turns smoothly, advances only along its facing vector, and uses a caller-provided occupancy check to keep motion in bounds. Keep visual orientation tied to that heading; models with a different authored forward axis can apply a fixed rotation offset. It currently drives pasture sheep and the two seed-selected, freely roaming sea boats. Their placement and initial headings are deterministic for a world seed.

Camera pose and lighting/background settings update the current camera and light objects. They no longer appear in the scene effect dependency list. Save serialization and `localStorage` writes are scheduled through `requestIdleCallback` when available, with a 350 ms deadline, and flushed on `pagehide`.

World replacement, asset readiness changes, gallery changes, and settings that change terrain geometry/material composition can still replace the scene. These are lifecycle boundaries rather than ordinary game actions. The terrain renderer still builds category layers during world initialization; a per-tile environmental instance updater is not yet implemented. The current state reconciliation deliberately leaves those layer objects and their seeded placements unchanged during construction. Consequently, the former overlap-fade behavior does not update dynamically after a new structure is placed. This is a known gap to address before treating terrain management as fully localized.

## Confirmed sources of work

The former renderer effect depended on road and structure serialization, player colors, construction legality, and construction mode. That meant normal gameplay state changes could dispose and reconstruct the scene, listeners, labels, ocean, and terrain layers. Those gameplay-derived dependencies are now outside the scene lifecycle.

The save effect also serialized the complete state and synchronously wrote it to local storage as soon as React committed each game update. This work is now deferred until the browser is idle, so rendering the accepted command can begin first. Dispatch remains authoritative and synchronous.

## Diagnostics

Turn on **Developer inspection** in a game to see the renderer panel. It reports sampled FPS, rolling average FPS, frame p95/p99/max, >50 ms spikes, CPU render p95, draw calls, triangles, material/geometry/texture counts, estimated texture memory, scene initialization count, category terrain builds and cache hits, last reconciliation time, engine dispatch time, and save time. The panel includes a rolling frame-time graph and an Export button that downloads a JSON snapshot with browser and viewport metadata.

WebGL does not expose portable GPU frame timing through the current renderer configuration, so GPU time is explicitly reported as unavailable. The panel samples only while enabled. Texture memory is an estimate from decoded texture dimensions and does not include driver-side allocations.

## Browser observations

A paired seed-42851 browser run at 1208×978 captured the standard 19-hex board before and after a valid initial settlement placement:

| Metric | Before placement | After placement |
| --- | ---: | ---: |
| Sampled frame rate | 120 FPS | 121 FPS |
| Frame p95 / p99 | 10.5 / 16.4 ms | 14.4 / 15.0 ms |
| Maximum frame in the reported window | 24.5 ms | 16.5 ms |
| Frames over 50 ms in the reported window | 0 | 0 |
| CPU render p95 | 2.7 ms | 2.6 ms |
| Scene initializations | 3 | 3 |
| Terrain-layer builds | 6 | 6 |
| Draw calls / triangles | 263 / 381,261 | 291 / 403,612 |
| Geometries / textures / materials | 139 / 20 / 209 | 150 / 22 / 237 |
| Estimated texture memory | 1.8 MB | 1.8 MB |

The valid placement was visible in the board. The live panel recorded dispatch at 3.9 ms, reconciliation rounded to 0 ms, and the subsequent save at 1.3 ms. An immediate sample around the click briefly showed an 180.8 ms maximum and one >50 ms frame, but that spike cleared from the next reporting window; it needs longer, automated tracing to attribute reliably. Earlier exploratory invalid clicks measured 0.3–7.9 ms for command rejection. Measurements are from the local browser and current machine; they are not a mobile or production benchmark.

No numeric pre-refactor frame or input-latency trace was captured before the code changes. The paired metrics show per-placement scene and terrain build counts stay flat, but do not provide a measured before/after speedup against the old renderer.

## Regression coverage and remaining work

The simulator suite includes unit coverage for entity identity retention/replacement/removal and bounded frame sampling. The manual browser playtest has also verified that ordinary construction updates preserve the running scene. Remaining work includes automated browser assertions for successful road/building interactions, localized environmental opacity updates, explicit animation-phase and ocean-identity assertions, GPU timing where supported, resource-growth checks across repeated game lifecycles, and the requested 37/61-hex, construction-stress, and 100-turn renderer benchmarks.

The AI-turn regression now accounts for opening inventories with no legal construction: the AI rolls as its own step, then ends the turn only when `endTurn` is its sole legal action. This keeps the test aligned with authoritative legal actions instead of requiring an unavailable construction.
