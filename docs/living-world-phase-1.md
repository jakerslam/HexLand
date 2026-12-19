# Living World Phase I

## Implemented

- Ambient view pauses AI and automatic turns, hides the HUD and provides fullscreen, gentle orbit, saved viewpoints, a bounded camera tour and following for visible boats and the bandit boss. Manual pointer input stops a tour or follow.
- Seeded clover, woodland litter, butterflies, rabbits and nighttime fireflies are presentation only. Wildlife respects undiscovered tiles and reduced motion.
- Settlement crates, barrels, benches and flower boxes use batched geometry and avoid roads and neighboring structures. Editable Blender sources and individual GLB exports are available in `assets/blender/hexland-settlement-details.blend` and `apps/web/public/assets/buildings/settlement-details/`. The runtime uses matching lightweight procedural geometry. Regenerate with `scripts/blender/build-settlement-details.py`.
- Residents can follow short road segments. River surfaces have moving highlights and seabed shading varies between sandy and rocky coast.
- Lighting scene presets include morning, midday, overcast, rainfall, golden hour, twilight, night and storm. Weather and lighting remain independently adjustable.
- River ambience joins the existing environmental mix. Expansion resources remain below standard resources with their counts to the left.

## Verification

The full automated suite and GitHub validation passed, including the new lifecycle tests. Type checking and the alpha build passed. The [browser evidence](evidence/living-world-phase1/) covers Classic and Rivers with eight structures each, night lighting, camera tours and follow controls. These are headless Chromium screenshots using software graphics. Run `node --import tsx scripts/living-world-phase1-check.mjs` against a local server to repeat. Set `HEX_URL`, `CHROMIUM_PATH` and `LIVING_WORLD_EVIDENCE` as needed.

The endurance runner `scripts/living-world-endurance.mjs` samples animation frame intervals, JavaScript heap and DOM counts during ambient view. Use a production preview to avoid development-server reloads. Set `AMBIENT_MINUTES` for duration and `HEX_URL` for the preview URL. It does not measure physical GPU utilization or audio device performance. A [30-minute production-preview run](evidence/living-world-phase1/endurance.json) completed with 60 samples, no browser errors and approximately 60 animation callbacks per second. Heap and listener counts fluctuated during the run. This measurement does not establish physical rendering throughput.

## Remaining limitations

This is an incremental implementation. The full requested artistic pass is incomplete. Additional authored terrain and shoreline variants, larger settlement prop families, architectural and construction refinements, coordinated cargo and vehicle activity, wildlife species, spatial audio mixing and musical pacing need further work. The studio has existing environment scenes and lighting controls but lacks the full 18-scene golden collection and dedicated composition controls. Matched historical before/after captures, physical-device testing, full audio review and 60-minute endurance measurements remain outstanding.
