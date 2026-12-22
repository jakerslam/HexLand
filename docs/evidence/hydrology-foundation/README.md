# Native river geometry checkpoint

Traders & Barbarians rivers, seed 123, 1280 × 800. Both captures use the same native project, scenario, camera mode and default lighting. The bridge runs with `HEX_HYDROLOGY=1` for the after capture.

The earlier implementation independently fitted a river curve in Three.js, carved a separate polyline in the geography field, and calculated a new water ribbon in the Unreal bridge. This experiment prepares one smoothed geometry record before native terrain meshing. Its centerline samples provide channel width, bed and water levels, flow direction and bank positions. Native terrain, water and decorative exclusion query that record. Existing scenario courses and game rules remain authoritative.

[Strategic before](strategic-before.png) · [Strategic after](strategic-after.png) · [Ground before](ground-before.png) · [Ground after](ground-after.png)

Strategic review shows a continuous wider strip and exposed banks. The current ground camera points through crops and does not inspect the river. Mountain meshes still overlap the river near its headwater. The opt-in result is a technical checkpoint, not accepted visual parity. Bridge positioning and protected-structure conflict handling still require direct validation. The native runtime was exercised and the existing native terrain and layered geography tests passed. No external asset was incorporated.
