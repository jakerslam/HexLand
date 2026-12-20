# Ground-level benchmark

[Baseline](ground-before.png) and [pass 1](ground-pass1.png),
[pass 2](ground-pass2.png), [pass 3](ground-pass3.png),
[pass 5](ground-pass5.png) and [pass 6](ground-pass6.png) use the same
native camera, viewport and renderer settings. Each adjacent JSON records the
source commit, map and image hashes, camera, cvars, timing and working tree
status. Documentation was uncommitted during capture. Pass 4 was an
intermediate material change without a separate locked capture.

The [target illustration](ground-target.png) is a generated paintover of
[its source](ground-target-source.png). It communicates canopy, surface and
lighting intent and can shift geometry. It is not a native screenshot.
The [rejected framing](ground-rejected-framing.png) shows why the original
camera was replaced.

[Ground camera glide](woodland-ground-glide.mp4) is a native 960 × 540
capture of pass 6. The [diagnostic walk](woodland-walk.mp4) is an automated
native character path on the same map. It exposes imperfect ground contact
and is not a polished locomotion benchmark.

From the repository root, after building the Unreal editor target, run

```sh
python3 experiments/engine-evaluation/unreal/tournament/studio-capture.py \
  --map Island_hybrid_woodland_v7 --output /tmp/hex-ground-v7
python3 experiments/engine-evaluation/unreal/tournament/studio-compare.py \
  docs/studio/evidence/ground-before.json /tmp/hex-ground-v7.json
python3 experiments/engine-evaluation/unreal/tournament/studio-motion.py \
  --map Island_hybrid_woodland_v7 --output /tmp/hex-glide.mp4
```

Set `UNREAL_EDITOR` to override the editor executable. Outputs must be new.
Use `--walk` for the diagnostic character route. The capture samples
15 seconds of wall-clock frame intervals after warmup at 1280 × 800 with a
60 FPS cap. Close other GPU-heavy applications for comparable measurements.
These are local native captures, and do not establish performance on other
hardware. See [metrics](../METRICS.md) and [independent review](../SESSION-REVIEW.md).

Launch the isolated study with
`experiments/engine-evaluation/unreal/tournament/launch.sh woodland`.
Omit `woodland` to launch the existing hybrid. The study remains experimental.

## Latest candidate

[Pass 7](ground-pass7.png) adds clustered low foliage and stones to the
pass 6 scene. The [pass 7 ground glide](woodland-ground-glide-v7.mp4) shows
the same native map in motion. The earlier glide is from pass 6. Source
geometry and generation scripts are in the Unreal tournament folder.
Use `Island_hybrid_woodland_v7` in the commands above to reproduce the latest
candidate. The launch option now opens pass 7.

The [strategic](v7-aerial.png) and [forest](v7-forest.png) views are native
960 × 540 screenshots from the pass 7 diagnostic walk capture. Their camera
positions are defined in `Source/HexLandLab/Private/HexTournamentMode.cpp`.
They are additional inspection angles, separate from the locked benchmark.
