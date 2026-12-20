# External acquisition siege

The isolated Unreal showcase uses acquired architecture and vegetation alongside
the existing terrain. Three.js, the gameplay engine and approved scenes remain
unchanged. The showcase is an experiment awaiting artistic approval.

## Evidence and decisions

The previous woodland passes used the same internally derived meshes because the
existing placement and quality gates were easier to satisfy than importing new
content. External imports also exposed texture-path failures and mismatched
pivots. The new workflow tests acquired models in an isolated scene first and
retains their original source files and import scripts. Generic procedural
placement is still useful for positioning assets on HexLand geography.

| Resource | Acquired | Executed | Integrated | Adopted | Evidence |
| --- | --- | --- | --- | --- | --- |
| Kenney Castle Kit, CC0 | Yes, 19 files | Unreal import | Castle study | No | [Manifest](../../experiments/engine-evaluation/unreal/acquired/architecture/manifest.json), showcase import script |
| Quaternius Medieval Village MegaKit, CC0 | Yes, 16 modules | Unreal import | Six modular homes | Experimental | [Manifest](../../experiments/engine-evaluation/unreal/acquired/residential/manifest.json), [v5 capture](evidence/external-village-v5.png) |
| Quaternius and Kenney vegetation, CC0 | Yes, 10 models | Unreal import | Compared in village iterations | Experimental | [Manifest](../../experiments/engine-evaluation/unreal/acquired/vegetation-tournament/manifest.json), [v2 capture](evidence/external-village-v2.png) |
| Poly Haven vegetation, CC0 | Yes, 3 models | Unreal import | Fern in v4/v5 | Experimental | [Manifest](../../experiments/engine-evaluation/unreal/acquired/vegetation/manifest.json) |
| Poly Haven PBR, CC0 | Yes, 5 sets | Unreal material graphs | Ground, path and foundations | Experimental | [Manifest](../../experiments/engine-evaluation/unreal/acquired/materials/polyhaven-manifest.json), [material capture](evidence/external-materials.png) |
| Broken Sky, MIT | Capture workflow adapted | Tests and native capture | Optional capture runner | Yes, tooling | [License and runner](../../experiments/engine-evaluation/unreal/tools/README.md) |
| ALS Refactored, MIT | Source inspected at `25201895ab2e65ee775762244fdd64e4a4838626` | UE 5.9 Mac editor and game targets plus native runtime | Isolated village locomotion study | Experimental | Patched upstream Control Rig API; a standing ALS mannequin moves over imported terrain in a camera-follow capture. Not retargeted to HexLand characters and not integrated into gameplay. |

The source manifests pin upstream URLs and hashes. Imported Unreal assets and
editable source downloads are kept together. The Kenney palette is assigned
explicitly because the GLB importer did not resolve its external texture paths.
Poly Haven roof and rock materials are available but are not yet applied to all
corresponding assets. The imported foliage is not approved for production.

## PCGEx and reproducibility

[PCGEx](https://github.com/PCGEx/PCGExtendedToolkit) at
`d1ea97400187384098570d4c291f8458bc1ef965` (MIT) compiled for the Mac UE 5.9
editor. The isolated graph runs its Lloyd Relax node between the native surface
sampler and mesh spawner. The editor generated 22 acquired tree instances.
The graph, map, upstream notices and observed counts are in
[the study folder](../../experiments/engine-evaluation/unreal/acquired/pcgex/study-result.json).
This is an editor integration, not a runtime performance comparison or a
replacement for the existing woodland. The plugin is deliberately opt-in.

From the repository root, using a new directory outside the repository:

```sh
UE="/Users/Shared/Epic Games/UE_5.9"
python3 experiments/engine-evaluation/unreal/tournament/prepare-pcgex-study.py \
  /tmp/hex-pcgex-study --restore-study \
  --build-script "$UE/Engine/Build/BatchFiles/Mac/Build.sh"
```

Open `/tmp/hex-pcgex-study/HexLandLab.uproject` and
`/Game/PCGExStudy/WoodlandRelaxRegion`. To regenerate the graph instead,
omit `--restore-study` and run `Content/Python/create_pcgex_study.py` through
`tournament/run-editor-python.py --interactive --project <study-project>
--marker HEX_PCGEX_STUDY_COMPLETE`. The pinned plugin checkout and compilation
require network access, Git and a matching Unreal C++ toolchain.

## Native visual comparison

[Baseline](evidence/ground-pass7.png) and [v3](evidence/external-village-v3.png)
use the same 1280 × 800 camera and daylight. [Native camera glide](evidence/external-village-v3-glide.mp4)
shows the experimental scene in motion. [v1](evidence/external-village.png)
showed floating-looking foundations and distracting colored foliage;
[v2](evidence/external-village-v2.png) improved the foundations but introduced
conspicuous dark rocks. v3 removes those rocks. v4 added doors and windows but its imported pine
foliage did not render well. [v5](evidence/external-village-v5.png) replaces
those trees with the Kenney forest kit and its own palette. The composition
still needs more architectural variety and independent artistic approval.

| Scene | p50 | p95 | p99 | Process memory |
| --- | ---: | ---: | ---: | ---: |
| Prior woodland | 20.97 ms | 22.43 ms | 23.33 ms | 6.30 GiB |
| External materials | 23.34 ms | 25.31 ms | 26.21 ms | 6.30 GiB |
| External village v3 | 30.80 ms | 33.74 ms | 35.09 ms | 7.56 GiB |
| External village v5 | 24.11 ms | 25.60 ms | 31.11 ms | 7.59 GiB |

Native UE 5.9 on Apple Silicon, 60 FPS cap, same locked camera, frame intervals
sampled 7–22 seconds after camera lock. These are single-run measurements and
include scene differences. The showcase is slower, so it has not replaced the
prior scene. Reproduce with `tournament/studio-capture.py --map
Island_external_village_v5 --output <new-path> --use-capture-runner`.
Open the normal project and load `/Game/Tournament/Island_external_village_v5`
to inspect the scene. Capture outputs include camera and map hashes.

## Decisions and remaining gaps

1. Quaternius roof and wall modules supplied the clearest architectural change.
   The imported Poly Haven ground and path maps add surface detail.
2. Native Unreal PCG plus PCGEx provided placement and relaxation. The Broken
   Sky capture runner avoided a second process lifecycle implementation.
3. PCGEx and the adapted Broken Sky runner are the previously identified
   repositories exercised here.
4. ALS now compiles and runs in an isolated UE 5.9 study. A terrain-following capture uses the upstream ALS mannequin; native player input and retargeting remain unverified. Infinigen remains an offline
   pipeline candidate; motion-generation weights and hardware remain unverified.
5. Replace generic material approximations and hand-placed woodland only after
   visual acceptance and a performance pass. Retain HexLand-specific topology.
6. Acquisition reduced the amount of original geometry needed. No comparable
   time-saved measurement is available.
7. Next evaluate a licensed locomotion sample on the actual rider and character
   rigs, then native water against the current scene. Confirm licenses and
   platform builds before integration.

The showcase and PCG study are not production-approved. No gameplay or deployment
changes were made. The isolated assets still need close-up and strategic review,
and the PCG graph needs matched performance and distribution tests.

## ALS compatibility

[ALS Refactored](https://github.com/Sixze/ALS-Refactored) at
`25201895ab2e65ee775762244fdd64e4a4838626` is MIT. The first UE 5.9 build
failed because UE 5.9 changed Control Rig single- and multi-parent accessors.
The [patch](../../experiments/engine-evaluation/unreal/acquired/als/patch-ue59.py)
uses the new hierarchy APIs. Both editor and standalone game targets compile.
An opt-in `UHexAlsStudyCapture` subsystem places the
upstream example pawn on imported village terrain, samples terrain collision
during a short deterministic walk, and follows it with a runtime camera. The
movement is scripted for reproducible capture; it is not an authoritative
gameplay controller and does not establish keyboard-input integration. The
capture sets ALS to its standing stance after aligning it with the terrain.
The mannequin and upstream environment still need artistic review. No HexLand
character has been retargeted. See the
[upstream playground capture](evidence/als-playground.png) and
[village walk recording](evidence/als-village-walk-v4.mp4).

Prepare an optional copy with
`python3 experiments/engine-evaluation/unreal/tournament/prepare-als-study.py
/tmp/hex-als-study --restore-study --build-script <UE>/Engine/Build/BatchFiles/Mac/Build.sh`.
The duplicated HexLand village map is `/Game/ALSStudy/Island_als`; the upstream sample can be opened at
`/ALS/ALSExtras/Levels/L_Als_Playground` in the prepared project.
Run `tournament/run-als-study.py <project>/HexLandLab.uproject --movie
<new-file.mp4>` to record the deterministic terrain walk. ALS is built only
in this external copy; the production project does not depend on it.
