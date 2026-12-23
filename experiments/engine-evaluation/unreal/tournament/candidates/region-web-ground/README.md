# Generated-region WebGround material proof (prepared, not native-validated)

## Why

The existing seed 456/789 native PCG studies render a pale fallback terrain.
The earlier direct assignment of `/Game/HexLand/WebGround/MI_*` rendered white.
Blender 4.3.2 inspection of **both tracked RegionHexSixSides FBXs** confirmed
931 vertices, 1,710 triangles, **zero color attributes and zero UV layers**.
The existing M_ground material multiplies vertex RGB by UV-sampled texture
influence, so both inputs are needed. The old fallback maps are preserved.

This candidate **adapts existing technology**: the Three.js renderer's
`createTerrainPigmentSampler` (same world-space field, seed and geography),
native bridge's 0.55 exposure and ten-meter world-space UV repeat, and existing
WebGround instance profiles/texture assets. No new external asset or
dependency, new shader system, original terrain geometry, or gameplay rule.
The six per-biome slots allow reuse of the existing instances.
The sampler is pulled in read-only; no Three.js or bridge modifications.
The prior palette/paintovers remain art targets, not evidence of integration.

## Reproduce (from repo root)

Use a fresh output directory outside the repository. The inputs below are
the actual tracked region exports from tournament commit
`8cf64ca6df69541a3f225544e26eef56cfd227cf`. A fresh exporter run matches 456
byte-for-byte and 789 within 1.12e-16 world units at one vertex; we deliberately
use the tracked source to avoid even tiny native fixture differences.

```sh
D=experiments/engine-evaluation/unreal/tournament/candidates/region-web-ground
U=experiments/engine-evaluation/unreal
O=$(mktemp -d)
pnpm install --frozen-lockfile
# esbuild bundles source SVG imports so the production sampler runs in Node.
pnpm exec esbuild "$D/prepare.ts" --bundle --platform=node --format=cjs \
  --loader:.svg=dataurl --loader:.png=dataurl --outfile="$O/prepare.cjs"
for SEED in 456 789; do
  mkdir "$O/$SEED"
  node "$O/prepare.cjs" "$U/tournament/regions/$SEED/pcg-region.json" "$O/$SEED/web-ground.json"
  export HEX_GROUND_JSON="$O/$SEED/web-ground.json"
  export HEX_GROUND_OUTPUT="$O/$SEED/RegionWebGround.fbx"
  blender -b --factory-startup --python-exit-code 1 --python "$D/build.py"
  HEX_GROUND_TEXTURES="$PWD/$U/migration/textures" \
    HEX_GROUND_PREVIEW="$O/$SEED/preview.png" \
    blender -b --factory-startup --python-exit-code 1 --python "$D/verify_preview.py"
done
```

The RGB values are linear and colors exported with FBX LINEAR mode.
Read-back compares every triangle by world-space corner coordinates, its
biome slot, every color/UV, and pigment continuity across coincident edges.
Blender's attribute allocation invalidates old RNA handles: reacquire both
layers before assignment. Initial read-back caught corrupt RGB and zero UVs,
so the corrected export is independently reimported rather than merely
checking the source scene. The preparer refuses an existing output and a
mismatched authoritative terrain identity.

## Evidence (Dec 23, Linux Blender 4.3.2)

| Seed | Source SHA-256 | Vertices / triangles | Distinct pigments | Maximum vertex color error | Maximum UV error | Shared-edge pigment error |
| --- | --- | --- | --- | --- | --- | --- |
| 456 | a62ca9a8b43edd02f5e6d8f15194c91f25be6a29bdac0bd305739d46a13f7767 | 931 / 1710 | 865 | 1.49e-8 | 2.21e-7 | 0 |
| 789 | f58ac0f2a75e09d3cfe848fc19c24af9a369bc3e40600cf999be418c39af452e | 931 / 1710 | 868 | 1.49e-8 | 2.21e-7 | 0 |

All six biome slots preserved. 11 existing flat hex/native terrain/geographical
layer tests passed. Python scripts compile; native script not executed.
Blender Cycles preview uses the original existing web texture images and
the instance mix/roughness parameters, neutral lighting, no water, vegetation
or structures. This is **not a recreation of the Unreal render**. Its broad
pigment variation is visible, but the low-resolution mountain shapes and
dark geometric/normal seams remain evident. Do not score this as a native art
upgrade. Original six-sided mesh topology is intentionally untouched.

Prepared FBX hashes: 456 `9e2331e1e15483cd48729c9908e39cc367d3dc120bda555b0f6129fb4ebb8171`;
789 `ea5d1f4f522952fea86dcef4bd7e7df9a05517ce6ce80060e88d0f53a690d7ec`.
A private artifact bundle contains exact files, JSON, previews and logs.
Regeneration may change FBX metadata timestamps; triangle/attribute validation
is the reproducibility gate.

## Native acceptance, pending Mac

First finish the scheduled woodland v7 access diagnostic and matched village
review. This study is independent and does not alter that priority.

In a fresh isolated editor checkout, make a **new** seed 456 study level:
`try_in_unreal.py` imports the candidate using explicit vertex-color Replace
([Epic API](https://dev.epicgames.com/documentation/en-us/unreal-engine/API/Editor/UnrealEd/EVertexColorImportOption__Type)),
verifies exact material slot names and bounds, and places a non-colliding
visual overlay. It hides only the original terrain mesh's rendering in the
**duplicate** level, retaining the original collision and separate forest
PCG surface. It refuses existing target map/mesh. The script is prepared,
not proven compatible with UE 5.9's selected importer. Run with existing
`tournament/run-editor-python.py --interactive --marker HEX_WEB_GROUND_STUDY_PREPARED <absolute-script-path>`
using the environment variables above. If importer drops colors or slot names, stop and keep fallback;
do not rewrite the default material, map or collision. Verify saved level
reload and collision, actual distinct non-white vertex colors/UV on imported
asset, unchanged forest counts, no visual overlay collision, then matched
unaltered baseline/candidate/baseline strategic and ground captures with
`studio-capture.py` and camera locks from generated-region evidence. Confirm
texture scale, seams, terrain readability and frame timings. Repeat seed 789
only if seed 456 passes. No adoption or playable improvement until native
evidence and creative review.
