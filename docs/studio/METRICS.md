# Studio metrics

Measurements must identify hardware, scene, settings and sampling window.
Avoid inferred agent-hours or unsupported time savings.

The previous [tournament](../../experiments/engine-evaluation/unreal/TOURNAMENT-REPORT.md)
recorded 8–9 second incremental native builds and short 960 × 540 frame samples.
Those samples are unsuitable for a sustained performance comparison.

See the [woodland source timings](../../experiments/engine-evaluation/unreal/migration/WOODLAND-VARIANTS.md)
and [locked capture evidence](evidence/README.md) for this session. Capture
wall time includes engine startup and the sampling window. Asset import time
and total production effort are separate measures.

## Session measurements

The M3 Pro Mac ran Unreal 5.9 at 1280 × 800 with a 60 FPS cap. These are
single warmed 15-second wall-frame samples, not isolated GPU timings.

| Scene | Frames | p50 ms | p95 ms | p99 ms | Process physical memory |
| --- | ---: | ---: | ---: | ---: | ---: |
| Hybrid baseline | 720 | 20.72 | 21.92 | 22.80 | 6.26 GiB |
| Woodland pass 1 | 704 | 21.14 | 22.89 | 25.08 | 6.30 GiB |

Launch to screenshot was 19.73 s and 20.48 s respectively. Full capture took
37.10 s and 38.12 s. Native incremental builds took 7.24–7.68 s. Blender
variant processing took 0.35 s excluding startup, and Unreal import took
approximately 16 s including startup. These measurements do not establish
manual production time savings. Repeat trials are needed to quantify variance.

Pass 2 recorded 691 frames, p50 21.50 ms, p95 23.52 ms, p99 25.32 ms
and 6.29 GiB. Pass 3 recorded 714 frames, p50 20.90 ms, p95 22.57 ms,
p99 23.47 ms and 6.29 GiB. The pass 3 screenshot took 20.88 s after
launch. All captures used the same camera and renderer settings. The
performance differences are small relative to the need for repeated trials.

Pass 5 recorded 673 frames, p50 21.08 ms, p95 25.77 ms, p99 54.82 ms
and 6.40 GiB. Pass 6 recorded 714 frames, p50 20.92 ms, p95 22.33 ms,
p99 23.13 ms and 6.28 GiB. The pass 5 tail spike needs a repeated run
before attributing it to scene changes. No isolated GPU timing was captured.
The native editor build after adding the camera glide completed in 13.42 s
wall time, including compilation and linking.

Pass 7 recorded 711 frames, p50 20.97 ms, p95 22.43 ms, p99 23.33 ms and
6.30 GiB. Relative to the baseline, the single-run p95 was 0.51 ms higher.
The machine reports Apple M3 Pro and 18 GiB physical RAM. These samples are
not proof of a performance improvement. Native build succeeded, TypeScript
checks passed, all 34 Unreal integration tests passed, and the native RPG
smoke test passed.

Dec 25 headwater composition: three warmed paired seed-123 bridge HTTP
session medians 6.029 s existing→6.373 s opt-in (including generation,
serialization and transfer); response 18,495,414→18,360,819 bytes. Linux
CPU only, no Unreal frame time. 24 deterministic tests and seven workspace
TypeScript checks passed. Blender BVH validated 17,523 sampled water hits
with no >2 cm penetration, both variants, across seeds 123/456/789; 1,848
bank hits with no absolute gaps >20 cm. Native strategic review pending.
