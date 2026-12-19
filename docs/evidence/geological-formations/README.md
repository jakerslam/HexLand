# Geological formation comparison

These production-renderer captures use Terrain Studio, seed 42851, clear weather and midday lighting. Strategic views use a 48° camera tilt and low-angle views use 68°. The camera rotation is 18° and zoom is 2.15.

- Original detailed uses the existing mountain and clay meshes.
- Continuous smooth retains the earlier height-field experiment for comparison.
- Connected detailed retains the original meshes and fills low gaps with localized saddles.

The screenshots are visual review material. Human artistic approval remains pending.

The capture script is `scripts/geology-studio-probe.mjs`. Point `HEX_URL` at a development-enabled build and set `GEO_EVIDENCE` to the output directory. `GEO_SHOTS` can select individual image names without the extension.
