# World orientation and environment

## Coordinates

The world remains a flat XY plane with Z up. Positive X is east and positive Y is north. Geographic bearings are clockwise degrees from north. Board angles in existing nautical code are radians counterclockwise from positive X. The conversion is `(90 - bearing) * π / 180`. The camera's up direction is derived from its rotation; the compass rotates with the view and clicking it restores north.

Axial coordinates still use `x = 1.5q` and `y = √3(r + q/2)`. Hex neighbors are only six particular bearings. Wind origin is where air comes from, while wind travel points in the opposite direction. Vessel heading and wave propagation point in their direction of travel. Distances are board units.

## Clock and conditions

The pure functions in `packages/world/src/orientation.ts` and `environment.ts` are independent of Three.js and React. The environmental clock caps frame steps at 100 ms, supports seeking and pauses, and is independent of turns. The default solar path makes one clockwise daylight loop in 15 minutes. Elevation ranges from 28 to 72 degrees. Light color, intensity and ambient intensity respond to elevation.

Seeded wind targets interpolate smoothly with a bounded angular rate. Gusts and calm periods use smooth envelopes. Intensity is a normalized artistic value, not meters per second. Wind is uniform across the world today; the sampling interface accepts a position for future regional fields.

## Production integration

The persistent renderer updates the directional light, hemisphere light, shadow map, water uniforms and existing animation inputs. The shadow map updates at a configurable rate, initially 10 Hz, with fixed bounds. The same solar vector and color drive the water highlights. Foliage, wheat, smoke, sails and windmills respond to wind strength and direction. Swells respond slowly to wind while small ripples respond immediately. Vessel navigation remains decorative and retains a small propulsion floor in calm conditions.

Settings persist in the existing settings store. Art Studio → Environment Lab uses the same WorldView, with scene selection, fixed lighting presets, time scrubbing, wind and shadow controls, JSON presets, recording and a benchmark matrix.

## Limits

This is a planar artistic daylight cycle, without latitude, night or weather fronts. Wave directions rotate gradually using a filtered bearing; phase is continuous in time but the changing direction can slightly shift wave crests across distant coordinates. Shadows use fixed bounds and periodic updates; large boards may extend beyond the shadow coverage. The existing sky backdrop remains static. Clouds and flags have no separate wind driven simulation. Wake history stays in world space without wind drift. Smoke samples current wind rather than preserving emission velocity. Existing woodland preview overrides can intentionally set their own wind direction.

The shadow pass and GPU time are not separately measured. Browser benchmark numbers are local observations and include scene warmup. Mobile and long duration profiling remain outstanding. Future authoritative weather must use synchronized simulation time and explicit rules.

## Reference study

The [Sea of Thieves technical art talk](https://history.siggraph.org/wp-content/uploads/2022/09/2018-Talks-Ang_The-Technical-Art-of-Sea-of-Thieves.pdf) informed the use of wave and sunlight signals for water color. [Three.js shadow documentation](https://threejs.org/manual/pages/shadows.html) describes the extra render passes behind the update scheduling. [Anno's daylight development blog](https://www.anno-union.com/bringing-light-into-darkness/) informed the focus on readable strategic scenes. The [Settlers environment art discussion](https://www.youtube.com/watch?v=qNUJgov_aHc) and [Breath of the Wild review](https://time.com/4369527/zelda-breath-wild-open-world/) informed the visual emphasis on terrain and coherent motion. Tiny Glade is a visual reference for soft light and contact shading. No external code or assets were incorporated for this system.

## Validation results

The local browser showed the compass reset and fixed golden and midday lighting. Browser logs reported no shader errors. Matching views are in [golden](assets/environment/golden-coast.jpg) and [midday](assets/environment/midday-coast.jpg). The [motion recording](assets/environment/environment-motion-1797448963838.webm) was decoded successfully.

The [24 case benchmark](assets/environment/benchmark-1797449461482.json) used four seconds per case with a fixed camera configuration. The local browser reported 120 FPS in all cases. For Classic boards with both effects enabled, frame time p95 was 8.7 ms for 19 hexes, 8.9 ms for 37 and 9.6 ms for 61. These are browser observations with a frame rate cap. The run did not isolate GPU or shadow pass costs.

The wake now starts behind the velocity vector. Its ribbons and surface disturbances fade out before the plane through the vessel perpendicular to travel. The forward bow effect was removed. A regression test covers sideways drift during a turn.
