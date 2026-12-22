# Three.js material and lighting study

This is an opt-in studio experiment. Production gameplay keeps its existing renderer settings and material response.

## Matched environment reference

Fixture: **Developed mixed board**, seed `42851`, 19 hexes. Environment Lab camera: rotation `18°`, tilt `38°`, zoom `1.2`; production renderer, custom quality preset. Both captures use the same authored world and renderer path. The baseline has surface relief disabled; the variant enables low-strength bump relief from the existing HexLand SVG textures.

| Baseline · relief off | Surface study · relief on |
| --- | --- |
| ![Production lighting and materials baseline](assets/environment/material-lighting-baseline-seed-42851.png) | ![Opt-in authored texture surface relief](assets/environment/material-lighting-surface-study-seed-42851.png) |

The images are equal-size `942 × 1322` captures. Character and wildlife poses can differ because their presentation animation is live; geography, camera fixture, time-of-day setting and renderer are held fixed. The relief is intentionally restrained. This is an inspection candidate, not an approved global material change.

A second comparison checks an optional lighting variant against the same environment baseline. Environment Lab can freeze both captures beside each other using **Save A reference** and **Compare A/B side by side**.

| Midday baseline | Golden lighting scene |
| --- | --- |
| ![Midday lighting baseline](assets/environment/material-lighting-baseline-seed-42851.png) | ![Golden lighting study](assets/environment/material-lighting-golden-study-seed-42851.png) |

The lighting experiment changes the environment lighting scene only; it does not alter the world seed, geometry, or gameplay.

## Where to inspect

- **Environment Lab → Experimental material study → Surface relief from authored textures** turns the effect on. It is off on entry and only supplies studio `materialOverrides` to `WorldView`.
- **Environment Lab → Save A reference**, then change the experimental control or lighting, then **Compare A/B side by side** captures the live renderer twice and presents a matched two-panel image view. “Return to live view” returns to the interactive scene. On narrow layouts these panels stack vertically.
- **Art Studio → Lighting → Form study · studio only** is an optional warm key / cooler fill preset. It is not applied by default. In Art Studio, set the fixture and category first, click **Save A**, change the lighting or material controls without changing the fixture, then click **Compare A/B**. It captures the current renderer and displays both frames together. On narrow layouts the frames stack vertically for legibility.
- **Art Studio → Materials** exposes the relief scale and the existing texture influence, color, roughness, metalness, and UV controls. Overrides stay in the studio configuration.

## Implementation notes and limits

The first texture experiment uses existing grayscale SVG color maps as bump sources. It adds material relief without acquiring new textures or replacing approved art. The underlying SVGs remain low-frequency 256 px patterns and contain no dedicated normal, roughness, or ambient-occlusion channels. Lighting and relief should be assessed in close inspection and strategic views before considering any production adoption. If the result is too subtle or creates noisy highlights, the next experiment should use authored normal/roughness maps for only the materials that benefit, with the original textures retained as fallback.

The art-lighting preset is a studio value in `ART_LIGHTING_PRESETS`; production game views continue to use the existing daylight preset. Environment Lab relief is passed only when its local toggle is enabled. No engine state, saves, or authoritative gameplay code is changed.

## Validation

- `pnpm --filter @hexlands/web typecheck` and `pnpm --filter @hexlands/web exec vite build` succeed.
- The renderer package typecheck still reports an unrelated existing test error in `src/atmosphere/wildlifeHabitats.test.ts` (`false` is not assignable to literal type `true`).
- The focused river, coastal-profile and farmland-clearance tests pass (10/10).
- Browser validation covered Environment Lab capture comparison and Art Studio A/B on the local Vite server. Art Studio uses a horizontal split above 520 px and a vertical split on narrower screens.
- The study controls are development-studio only and are not exposed in the player UI.
