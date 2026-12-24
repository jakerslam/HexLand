# Riverbank material and contact study (prepared, not native-tested)
 
Base: `codex/hydrology-foundation` at `33c699131cf52802155130cfd85553cbf23d1b33`.
Existing [strategic native evidence](../../../../../../docs/evidence/hydrology-foundation/strategic-after.png)
shows orange clay strips and clipped headwaters. Art Bible target: muted warm
soil and small stones at the wet edge, without changing courses, topology,
structure locations or water shape. The committed source screenshot SHA-256 is
`aec507c62ee9f5cd764818b9e0460b5779de1425741bc7eb73329bef65ff6858`.
Image generation was unavailable (usage limit); no generated paintover or
native before/after was produced. The attached diagnostic sheet uses the
original native screenshot and actual Blender renders, not an imagined result.

## Acquisition and evidence

Two complementary complete 1K PBR texture sets from Poly Haven, CC0-1.0
(commercial use and redistribution permitted). Selected warm gray
[River Small Rocks](https://polyhaven.com/a/river_small_rocks), 2.9 m repeat
(Rob Tuytel and Rico Cilliers); [Brown Mud Rocks 01](https://polyhaven.com/a/brown_mud_rocks_01),
1.3 m repeat (Rob Tuytel), is the darker wet-earth alternative. Exact download
URLs, size, provider MD5, SHA-256, tint and repeat are pinned in adjacent
manifests. Source maps: BaseColor, DirectX and GL normals, roughness, AO;
10 files total, all downloaded and decoded at 1024². Original files retained
in the private candidate bundle; fetch by pinned hash into a new local folder.

The existing native bank shader is `M_clay`; its tangent frame is calculated
from *water* faces, omitting 622 bank-only vertices across these two rivers.
Prepared an opt-in material import using the existing external PBR graph
pattern, explicit color spaces and DirectX normals; when the chosen material
resolves, calculate bank tangents from bank faces, with no geometry/collision
changes by that flag. Missing material or conflicting flags retain the old
shader/tangents. No Unreal import or C++ build was possible on the offline Mac.

Material alone could not fix contact: the old outer edge uses uncarved
height where the terrain underneath is carved. The shared carved-height sampler
reduced gaps but left 150 outer-edge samples >20 cm and one >20 cm below
the actual export. Reused Three.js CPU raycasting over the *same exported flat
terrain triangles*, then applied 3 cm separation. Exclude fog/lakes, retain the
shared carved surface if no triangle is hit or a higher conflicting mesh
exceeds 1 m difference. This is opt-in only (HEX_HYDROLOGY=1 plus
HEX_RIVER_BANK_CONTACT=1 on flat regions). No change to river course, width,
water faces or vertices, terrain, vegetation, structure/road positions,
game rules or default renderer.

| Export measurement | Original hydrology | Shared-height first trial | Actual triangle contact |
|---|---:|---:|---:|
| Outer vertices checked with terrain intersection | 616 | 616 | 616 |
| >20 cm above terrain | 613 | 150 | 0 |
| >20 cm below terrain | 0 | 1 | 0 |
| Largest positive gap | 5.422 m | 0.539 m | 0.03019 m |

Six mouth vertices have no terrain hit in each study; they use the shared
carved-height fallback. The old/opt-in JSON compares all terrain, vegetation,
roads, structures, ports, actions, targets, decorations, shoreline, prototypes
and status exactly. Only outer rows' heights change; both river index arrays
and interior water edge/center positions are preserved. With the flag off,
all response fields except generated session UUID matched the clean base.
This is rendered-mesh contact evidence, not collision or native visual approval.

Blender 4.3.2 CPU Cycles, 960×600, 24 samples, locked location (-19.5,-1.5,4.58986) m
looking at (-13.6,-6.4,1.25) m in Unreal-aligned coordinates. Source terrain
pigments and triangle geometry, diagnostic water and clay, no scene foliage
or native shaders. Compared original clay proxy, each acquired PBR on old
geometry, and stone on new geometry. Stone is the stronger first candidate
because it reads as restrained gray-brown gravel at ground distance rather
than a very dark mud strip; the gap shrinks dramatically, but the banks still
read as uniform ribbons and water is a flat proxy. Mouths, bridge approaches,
mountain intersections and native materials remain separate checks.

14 deterministic tests (native terrain, regional projection, layered geography,
two new bank-contact tests), scoped strict TypeScript and Python syntax checks
passed. The bridge smoke test completed one turn in all five modes; its later
Expedition move returned Unsupported expedition command on both unmodified
default and opt-in hydrology, so it is an existing failure, not a full green
smoke suite. Three local paired HTTP session requests after warmups, same
seed/settings: median 4.753 s old / 5.001 s candidate, includes mesh generation,
serialization and transfer on Linux CPU; not native frame timing.

## Reproduce and next native experiment

From the isolated repo root (after dependency install):
```sh
D=experiments/engine-evaluation/unreal/tournament/candidates/riverbank-materials
python3 "$D/fetch.py" /tmp/hex-riverbank-textures
# With the existing bridge launcher (local only); use a bundled esbuild fallback
# with --loader:.svg=text --loader:.png=dataurl if package resolution requires it.
HEX_HYDROLOGY=1 experiments/engine-evaluation/unreal/run-bridge.sh
# Request POST /session: {"mode":"tradersBarbarians","scenario":"rivers",
# "seed":123,"radius":3,"terrain":true,"interactiveSetup":true}
# Save response as BASE_JSON; repeat bridge with HEX_RIVER_BANK_CONTACT=1
# for CANDIDATE_JSON. Do not omit HEX_HYDROLOGY.
python3 "$D/verify_geometry.py" "$BASE_JSON"
blender -b -t 6 --python "$D/compare_contact.py" -- "$BASE_JSON" "$CANDIDATE_JSON"
blender -b -t 6 --python "$D/preview_blender.py" -- "$BASE_JSON" /tmp/hex-riverbank-textures /tmp/hex-original-preview
blender -b -t 6 --python "$D/preview_blender.py" -- "$CANDIDATE_JSON" /tmp/hex-riverbank-textures /tmp/hex-contact-preview river_small_rocks
```

On the authorized Unreal-capable host, after the existing woodland access
diagnostic and matched village review, build this isolated branch. Import
only to `/Game/HexLand/RiverBankStudy` with no replacement:
```sh
HEX_RIVERBANK_TEXTURES=/tmp/hex-riverbank-textures python3 experiments/engine-evaluation/unreal/tournament/run-editor-python.py \
  "$D/import_unreal.py" --marker HEX_RIVERBANK_MATERIALS_COMPLETE --interactive
```
Verify four imported textures per set, expected normal/sRGB/rough/AO flags,
material shader compile and path resolution. GL normals were retained for
Blender only. Script Python syntax has passed; Unreal API calls untested.
Capture with `capture-standard.py --seed 123 --modes tradersBarbarians --scenario rivers`
and unique suffixes. Test both strategic and `--ground --river-bank-focus`
(locked near-bank diagnostic, seed 123 only; camera must match actual
manifest, not historical crop-facing ground view). Same native executable,
camera, lighting and resolution; begin with hydrology existing bank shader
and contact flag off, then `--river-bank stone` with contact off, then same
material with contact flag on; repeat the baseline and compare. Optionally
compare `--river-bank mud`. Verify material resolve logs, no floating/clipping
at mouths/headwaters, road/building/bridge continuity, collision remains
unchanged, and compare repeated warmed native frame times. Do not approve the
new art or replace the default from Blender measurements alone.
