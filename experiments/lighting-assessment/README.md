# Lighting assessment

This is a visual and code-path audit of the production `WorldView` renderer on the refreshed main base `1cc981b3aba1c2bdc6d2ee073ea8251f06f1f91e`. It does not change lighting behavior.

## Matched production-renderer captures

The Environment Lab used its `Flagship environment` scene, seed 42851, the same camera and composition, low graphics quality, and a 1440 × 1000 viewport. Each state was paused and allowed to settle before capture. The samples are `midday`, `golden`, `overcast`, and `night`; see [evidence](evidence/).

The captures were made in headless Chrome using its software WebGL path. They confirm the states render without browser or shader errors. They are visual comparisons only and do not measure physical GPU performance. The Environment Lab capture surface includes its controls, which were held in the same layout across the set.

## Architecture checked

- `worldClock.ts` supplies deterministic clock readings and solar positions. Daylight, day/night, and fixed lighting modes exist; the Environment Lab exposes named midday, golden, overcast, twilight, night, and storm scenes.
- `WorldView` combines directional sunlight with hemisphere sky/ground light. Day/night adds opposite moonlight and enables settlement and harbor lamps. Weather attenuates solar and ambient intensity and drives the cloud and precipitation presentations.
- Directional shadows use PCF soft filtering and a fixed orthographic coverage. Graphics profiles adjust shadow-map resolution and refresh rate from low (1024, 3 Hz) through ultra (3072, 15 Hz). The renderer output color space is sRGB. No explicit tone-mapping or exposure setting is configured.
- The ocean has a planar reflection target at medium and higher quality. Low quality intentionally uses the sky contribution without the target. No separate scene-wide environment probe or contact-occlusion pass is present.

## Finding

The matched samples show distinct, readable lighting states and lighting-linked lamps and atmospheric effects. The code uses a small, stylized two-light architecture with bounded shadow and reflection cost. Although an explicit tone-mapping/exposure stage or a separate contact-occlusion pass could be explored, this audit did not establish a concrete defect that warrants changing the shared production lighting foundation. No such change is included; creative direction and close-view review remain appropriate before a broader lighting rewrite.

## Capture report

`evidence/report.json` records the scene, seed, viewport, quality tier, requested lighting states, and captured error list.
