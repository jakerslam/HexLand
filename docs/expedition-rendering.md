# Expedition rendering measurements

The renderer now batches static ground, hex borders and fog puffs. Tiles with changing fog materials remain separate, and invisible ground meshes retain their original picking geometry. Fog puffs retain six render layers and wind-driven motion.

The initial island framing remains close. Zooming out now uses the full playable map fit as its lower limit, allowing players to inspect the unexplored region.

## Matched browser samples

Headless Chromium, 1280 × 800, low graphics, seed 50100, five-second samples. The WebGL backend was not independently verified. These samples do not establish physical-device performance.

| View | Calls/frame before | Calls/frame after | FPS before | FPS after |
| --- | ---: | ---: | ---: | ---: |
| Starting view | 495 | 294 | 3.41 | 3.43 |
| Zoomed out | 1,892 | 426 | 4.26 | 4.57 |

The zoomed-out baseline includes the same camera-limit correction so the views can be compared. Frame rates remain below target on this headless backend. Draw-call reduction alone has not resolved the rendering bottleneck.

[Starting before](visuals/expedition-performance/starting-original.png) · [after](visuals/expedition-performance/starting-batched.png) · [Zoomed before](visuals/expedition-performance/zoomed-original.png) · [after](visuals/expedition-performance/zoomed-batched.png)

[Starting measurements](visuals/expedition-performance/starting-batched.json) · [Zoomed before](visuals/expedition-performance/zoomed-original.json) · [after](visuals/expedition-performance/zoomed-batched.json)

Run `PROFILE_LABEL=sample PROFILE_FULL_MAP=1 node --import tsx scripts/expedition-render-profile.ts` against the development server on port 4173. Set `PROFILE_SCREENSHOT=1` to capture the view.
