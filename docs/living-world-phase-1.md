# Living World Phase I — first increment

## Implemented

- Ambient viewing is available from in-game Settings. It pauses AI and automatic turns, hides the HUD, and offers a fixed view, gentle orbit, fullscreen where supported, per-map saved viewpoints, audio toggles and a low-power graphics toggle.
- Pasture clover and woodland leaf litter use seeded spatial colonies. Woodland details participate in existing infrastructure clearances.
- Sparse fireflies appear at night in suitable terrain and stay hidden over undiscovered tiles. Reduced motion stops their movement.
- Lightning intensity and thunder volume have independent controls.
- Rain uses cloud-local precipitation, with one wind-aligned fall direction. Both endpoints of each streak share the same speed.
- Expansion holdings appear beneath the standard resource column with the count to the left of the icon. Existing commodity, gold and fish panels remain accessible.

## Validation

Desktop and landscape mobile Chromium emulation exercised Settings entry, camera bookmarks, orbit and return. Cities & Knights resource order and number alignment were checked on both viewport sizes. Screenshots are in [living-world evidence](evidence/living-world/). The benchmark JSON records 90 animation frames per sample at low graphics quality on headless Chromium. This measures browser frame callbacks on the local machine and does not establish GPU throughput or physical mobile performance.

The full TypeScript checks, automated tests and development and alpha builds were run. Rain shader checks used the browser probe in `scripts/rain-render-probe.mjs`. To repeat the ambient checks, run `scripts/living-world-probe.mjs` against the local web server. Set `HEX_URL`, `CHROMIUM_PATH` and `LIVING_WORLD_EVIDENCE` as needed.

## Remaining work

This increment covers part of the requested initiative. Forest and pasture visual review, broader terrain and shoreline refinement, original Blender settlement props, wildlife beyond fireflies, coordinated settlement activity, construction and transport polish, detailed audio mixing, cinematic tours and follow-camera controls remain open. Matched historical visual comparisons, physical-device tests and long-duration endurance measurements remain outstanding.
