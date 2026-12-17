# Ground initialization baseline

Run `node --import tsx scripts/benchmark-organic-ground.ts` from the repository root. Seed 42851, Classic terrain transitions, radii 2, 3, 4 and 8. Each case discards one warmup and measures five runs. The enabled case samples the organic influence field at each ground vertex. The disabled case constructs the same ground without field sampling. This isolates field cost and excludes material creation, pigment caching, GPU work and browser startup.

A local Node 24.22.1 run produced the following milliseconds.

| Tiles | Disabled p50 | Enabled p50 | Enabled p95 |
| ---: | ---: | ---: | ---: |
| 19 | 20.22 | 72.97 | 74.39 |
| 37 | 31.14 | 117.77 | 120.48 |
| 61 | 46.29 | 183.26 | 189.09 |
| 217 | 110.60 | 498.84 | 501.24 |

These are CPU measurements on the development machine. They do not establish frame rates or total initialization latency. Next measure the production renderer with identical camera and quality settings and compare its cached pigment path before choosing a sampling optimization. Preserve shared edge colors when changing sampling.

## Exterior height sampling optimization

The exterior seabed query now caches nearby boundary segments per elevation field and compares squared distances before taking one square root. This preserves the original distance calculation and avoids rebuilding neighborhoods for each slope sample.

After this change, the same benchmark measured p50 milliseconds of 47.64, 80.43, 128.96 and 392.81 for organic ground at 19, 37, 61 and 217 tiles respectively. Run-to-run CPU measurements vary. A trial using bilinear pigment interpolation was discarded because it increased cost on larger boards and introduced boundary error.

## Curved shared surface

The physical sampler now uses bounded cubic triangular patches with shared edge controls and canonical node heights. Roads, buildings and rendered terrain sample the same surface. Edge controls stay within endpoint heights, preventing overshoot. Shared edges are continuous in height; the patch construction does not guarantee identical cross-edge derivatives.

After the change, the same ground benchmark measured organic p50 of 37.82, 64.49, 104.13 and 323.60 ms at 19, 37, 61 and 217 tiles. Disabled p50 was 6.74, 11.60, 17.67 and 52.22 ms. These runs include different sampler implementations and local timing variability, so they cannot isolate the interpolation cost. The Environment Lab was inspected in the browser using the production village coastline scene. Broader motion and hardware validation remains outstanding.

## Integrated browser run

The [24-case run](assets/environment/benchmark-1797463834102.json) used seed 42851 and four seconds per case in the local browser. With both dynamic sun and wind enabled, Classic 19/37/61 averaged 69/65/59 FPS, with p95 frame times 19.5/19.3/20.8 ms and initialization 1,271/1,630/2,127 ms. The browser and graphics environment differ from the earlier run, so this is not a controlled before/after comparison. GPU timings and mobile measurements remain unavailable. The 61-tile case misses the 60 FPS target.

The production renderer's revised flagship fixture is shown in the [still](assets/environment/environment-frame-1797464071458.png) and [motion recording](assets/environment/environment-motion-1797464081652.webm). The image was inspected and the recording decoded with OpenCV. The scene is an art fixture, not a playable save. A previous screenshot in the environment documentation is from the earlier village scene.

## Surface refinement and cache validation

A local headless Chromium run after adding slope-aware materials measured 1,584 / 2,052 / 2,822 ms initialization for 19 / 37 / 61 tiles. Sharing the sampled influence field between pigment and surface weights reduced these to 1,261 / 1,572 / 2,074 ms in the [follow-up run](assets/environment/benchmark-1797465589266.json). Both runs used seed 42851, 1440×900 viewport, and four seconds per case. The [pre-cache results](assets/environment/benchmark-1797465441911.json) and follow-up reported 60 FPS with dynamic sun and wind in this browser, with p95 near 17 ms. These are local headless results and should not be interpreted as mobile or GPU timing results.

The revised flagship is shown in the [current still](assets/environment/environment-frame-1797465654827.png) and [motion recording](assets/environment/environment-motion-1797465815992.webm). The recording was decoded successfully. The earlier [still](assets/environment/environment-frame-1797464071458.png) shows the previous composition.

## Crop detail levels

The [crop LOD run](assets/environment/benchmark-1797466108269.json) used the same headless browser setup. At strategic zoom the shared simplified stalk geometry reduced reported triangles in the dynamic sun/wind cases from 600,449 to 425,601 for 19 tiles, 1,042,128 to 736,976 for 37 tiles, and 1,664,224 to 1,136,608 for 61 tiles. Initialization remained variable. The [current flagship still](assets/environment/environment-frame-1797465998444.png) shows the strategic crop detail. Zooming in restores the full geometry with hysteresis.

## Woodland detail and GPU diagnostics

The procedural woodland layer now switches to a reduced mesh below zoom 1.0 and restores full detail above 1.3. Mature oak, pine and birch meshes use 1,318 / 493 / 1,362 triangles at distance versus 2,582 / 829 / 2,402 at full detail. The same placements and wind attributes are retained. The Environment Lab views were inspected at zoom 0.9 and 1.4.

The [GPU diagnostic run](assets/environment/benchmark-1797467781827.json) recorded asynchronous WebGL2 timer-query samples in all 24 cases on this local headless browser. Dynamic sun/wind Classic 19 / 37 / 61 measured 60 / 60 / 60 FPS and p95 17.1 / 17.0 / 17.0 ms. Individual GPU samples were 5.74 / 12.66 / 3.76 ms. These are point samples of the whole render, including reflection passes, and do not establish per-shader cost or physical mobile performance. Unsupported or disjoint samples are omitted.

## Building detail

The generated strategic index buffers reduce unique village triangles from 3,133 to 2,386 and city triangles from 10,454 to 7,725. Shared vertex buffers and original animation transforms are retained. The Environment Lab city was inspected on either side of the zoom threshold. These are mesh counts, not measured frame-time savings. The ship asset showed negligible improvement with the same simplifier and remains full detail.

## Sustained scene memory

A 60-second idle flagship run in local headless Chromium at 1440×900 sampled JavaScript heap after explicit garbage collection every 10 seconds. Heap ranged from 27.0 to 28.1 MB and ended at 27.8 MB. DOM counts remained at 741 nodes and 225 listeners. [Raw samples](assets/environment/browser-stability.json). This does not measure GPU memory or establish long-match stability.

## Low-end browser emulation

The [mobile CPU benchmark](assets/environment/mobile-cpu-benchmark.json) used a 390×844 viewport, device pixel ratio 1 and Chromium 4× CPU throttling on the local Apple M3 Pro with 18 GB memory and macOS 26.5.1. Each case warmed for 2.5 seconds and sampled animation frames for four seconds. Low quality averaged 60.0 / 60.0 / 54.8 FPS for 19 / 37 / 61 tiles, with p95 16.7 / 16.7 / 33.4 ms. High quality averaged 60.0 / 60.0 / 53.0 FPS. This is browser emulation and does not reproduce a mobile GPU or thermal limits.

The production-preview full match ran for about 75 seconds at fast AI speed. The separate 60-second idle heap sample used explicit garbage collection and is not a GPU memory measurement.

## Expanded production benchmark

The [68-case report](assets/environment/environment-benchmark.json) uses seed 42851, the custom graphics profile, Chrome for Testing 153 on an Apple M3 Pro with 18 GB RAM. It covers the Environment Lab scenes, four sun/wind combinations, and camera, construction, worker and upgrade activity. Each case uses two seconds of warmup and four seconds of measurement. Frame percentiles are from the renderer's recent frame window at the end of each case, and GPU time is an asynchronous point sample.

With sun and wind enabled, 19 / 37 / 61 / 217 tiles reported 60 / 60 / 60 / 60 FPS, with p95 16.9 / 17.2 / 18.2 / 31.0 ms. The 217-tile stress case misses the frame-time target and initialized in about 4.55 seconds. The sun-only stress case reported 56 FPS. These are headless results, not a guarantee for other GPUs.

[Two consecutive full matches](assets/environment/browser-match-stability.json) were sampled after explicit garbage collection. Heap rose from 25.2 to 27.8 MB during the first match and 27.8 to 29.8 MB during the second. Event histories grow during a match and the second match retained additional listeners. Longer repeated-match and native GPU memory profiling remain useful. Shadow render targets are now explicitly disposed when rebuilding the scene.
