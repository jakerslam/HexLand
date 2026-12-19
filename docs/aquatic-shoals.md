# Aquatic shoals

Fishing production, token ownership and mission availability remain controlled by the engine. The renderer maps the existing coastal point locations to the nearest distinct hex with usable water. Lake and revealed expedition sites use their existing tile IDs. Decorative movement never grants resources.

The shared shoreline query uses the terrain and beach polygons used by boats. It also uses the rendered shoreline stone sites and the dock berth transform. Boats avoid the dock footprint while fish can pass under the deck and avoid its support piles. The current seabed is a flat plane, so this is not a general bathymetry simulation.

The reef fish source is in `assets/blender/aquatic/reef-fish.blend`. Rebuild it with Blender and `scripts/blender/build-reef-fish.py`. The runtime GLB is shared by instanced meshes. Steering runs at 20 Hz, with speed-dependent tail animation and occasional surface rings. Reduced motion freezes swimming and rings.

In development, append `?aquaticDebug=1` to show habitat outlines, sampled wet positions and heading lines. This uses the production habitats. A dedicated studio panel and editable simulation controls remain future work.

Run the deterministic tests with `node --import tsx --test packages/renderer/src/aquatic/*test.ts`. The browser probe is `scripts/fishing-shoals-probe.mjs`. Set `FISH_VIDEO=1` to record, `FISH_MOBILE=1` for a touch viewport, and `HEX_URL` to select the server.

Before and after screenshots and browser recordings are in `docs/evidence/aquatic-shoals`. They show separate seeded games, so the board layouts differ.
