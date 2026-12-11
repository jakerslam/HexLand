# Village and City Models

Village and City structures are rendered as real low-poly 3D geometry. The renderer batches the models into a shared mesh so a larger board does not add a draw call for every structure.

## Village

- Three small cottages grouped directly on the terrain
- Cream plaster walls, gabled roofs in the owner's color, doors, windows, and chimneys

## City

- Four individually modeled cottages grouped in a compact cluster
- The City cottages are larger than Village cottages, with separate gabled roofs and slightly varied heights and tones
- Owner-colored roofs remain consistent with roads and player markers

The translucent construction ghost is generated from the same Village or City geometry as the placed structure. It appears only over a valid location and stays visible when the player cannot yet afford the build. Lake-adjacent nodes raise the model base to the lake surface. Models use matte materials and receive the current scene lighting and shadows. Raised plot plates and terrain-clearing circles have been removed so the surrounding tile remains visible.

Use **Village & City Gallery** from the main menu to inspect the individual models, compare them, adjust camera tilt and lighting, and view a multi-structure board.
