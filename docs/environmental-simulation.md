# Environmental simulation

## Architecture audit

The world clock stores simulation minutes and advances on game events. The
environment clock drives cosmetic animation with capped frame deltas. Solar
lighting and seeded wind already use shared world functions. The renderer
owns cloud sprites, projected terrain shadows, rain, ocean shaders and
vegetation animation. Environmental audio is managed by the web app.
The Environment Lab already provides lighting, wind, scene, time, capture,
recording and benchmark controls.

Previously daily weather was global. Clouds, rain and audio each consumed
the daily preset, with renderer-only blending. Wind sampling was global and
terrain did not influence precipitation. There was no persistent surface
weather state. Terrain elevation, slope and water geometry already have
independent world-space samplers.

## Shared atmospheric field

`sampleAtmosphere(seed, position, days, mode, terrain)` is a pure world-space
sampler. Time is measured in simulation days, starting at zero. It uses
interpolated seeded noise and a moving lattice to vary cloud and precipitation
coverage smoothly across the map. Daily presets blend near day boundaries.
Explicit weather overrides retain uniform coverage and precipitation for
inspection. Optional elevation, coastal proximity and exposure affect
temperature, humidity, wind and precipitation. The 32-day seasonal cycle is
a presentation convention. Weather currently has no effect on game rules.

The renderer samples the field for individual clouds and a 24 × 24
precipitation texture. Terrain elevation and proximity to lake centers are
cached at field creation. Rain and snow share a particle geometry with
different motion. Lighting and audio use the center sample. The existing wind
system still drives cloud and ocean motion, so its direction can differ from
the atmospheric lattice's drift. The lab exposes a movable field probe.
Gameplay samples use the saved world clock. The lab can use cosmetic playback
time and its selected seed. Quality settings do not affect gameplay.

## Status and remaining work

| Capability | Status |
| --- | --- |
| Seeded spatial sampling, seasonal temperature, daily blending | Implemented and unit tested |
| Local cloud visibility, tint and precipitation field | Implemented, visual review pending |
| Terrain temperature and coastal humidity | Partial, approximate coastal distance |
| Weather Lab field inspection | Implemented |
| Cloud shadows, waves, wind and vegetation | Existing systems, further integration needed |
| Front placement, pressure systems and terrain rain shadows | Outstanding |
| Persistent wetness, snow, puddles and drainage | Outstanding |
| Fog, lightning, thunder, seasonal vegetation and hydrology | Outstanding |
| Architecture, character and transportation responses | Outstanding |
| Forecasts, overlays and gameplay modifiers | Outstanding |
| Full studio presets, reference scenes and visual review | Partial, outstanding |
| Matched weather benchmarks, recordings and device testing | Unverified |

Surface moisture and snow fields currently describe active precipitation and
are not persistent accumulation. No gameplay consequences are enabled. Future
authoritative modifiers require versioned rules and deterministic saved state.

## Validation and provenance

Run `pnpm typecheck`, the world atmosphere tests and the web production build.
The field uses procedural noise and existing cloud and precipitation assets.
Existing audio provenance is recorded in
[asset sources](../apps/web/public/audio/ASSET-SOURCES.md).
The shared-gameplay benchmark is recorded separately under
`docs/benchmarks/shared-gameplay`. Its SwiftShader backend differs from the
Apple Metal backend in the historical baseline, so frame rates cannot be
compared directly. Physical-device performance and visual quality remain
unverified.
