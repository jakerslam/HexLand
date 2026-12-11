# Village and City Models

Village and City structures are rendered as real low-poly 3D geometry. The renderer batches the models into a shared mesh so a larger board does not add a draw call for every structure.

## Village

- Three individually modeled cottages grouped as a hamlet
- Cream plaster walls, timber framing, gabled roofs, stone foundations, doors, windows, chimneys, and small porches
- Natural building materials carry the silhouette; owner color appears as restrained roof trim and accents

## City

- A larger central civic hall and two larger cottages form a compact town
- Taller rooflines, stone bases, separate gables, and varied tones distinguish a City from a Village
- Owner-colored accents stay consistent with roads and player markers without coloring the whole settlement

The translucent construction ghost is generated from the same Village or City geometry as the placed structure. It appears only over a valid location and stays visible when the player cannot yet afford the build. Building foundations sample the same relief functions as mountain and clay terrain, seating the model on or into the terrain without flattening or cutting peaks. Lake-adjacent nodes raise the model base to the lake surface. Models use matte materials and receive the current scene lighting and shadows. Raised plot plates and circular terrain-clearing discs have been removed.

Use **Village & City Gallery** from the main menu for the focused models. The **HexLand Art Studio** also supports terrain-specific building previews, placement ghosts, camera and lighting presets, and multi-structure compositions.
