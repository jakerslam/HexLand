# Headwater composition study (opt-in, prepared; no native approval)

Base: experiment/unreal-riverbank-contact-intake at
6e44c11cc1e149283e573263989641de2f81266a. The two mountain sources in the
[actual seed-123 strategic hydrology checkpoint](../../../../../../docs/evidence/hydrology-foundation/strategic-after.png)
(33c699131cf52802155130cfd85553cbf23d1b33, 1280×800, SHA-256
aec507c62ee9f5cd764818b9e0460b5779de1425741bc7eb73329bef65ff6858)
read as broad canals through cliffs. Reuse the Dec 24 prepared bank-contact
and licensed Poly Haven stone/mud sets, not reacquired.

## Acquisition and decision

The existing production Three.js riverPresentation.ts narrows the first
tenth of a ribbon. Adapt this established approach to the native hydrology
sample field: 55%→100% smooth source-width profile in first 12% of course,
minimum widened to suit actual native triangles. Bank influence narrows
with it. [UE 5.9 Water Body Actors](https://dev.epicgames.com/documentation/unreal-engine/water-body-actors-in-unreal-engine)
supports spline widths, depths and Landscape Brush; evaluating this on
a Landscape-based native terrain would need separately authorized native
execution. Our runtime uses generated procedural meshes and authoritative
TypeScript geography; don't create a competing river/heightmap or mask
defects with another model. [PCG biome samples](https://dev.epicgames.com/documentation/unreal-engine/procedural-content-generation-pcg-biome-core-and-sample-plugins-reference-guide-in-unreal-engine?lang=en-US)
support bounds-aware exclusion, reference-only; no new plugin needed.
No downloads, license obligations, or purchases.

Actual Blender BVH samples of the prior bank-contact export did NOT detect
terrain projecting through sampled water, including mountain reaches.
The old screenshot alone is insufficient to diagnose clipping. A measurable
problem is broad source excavation and inconsistent shading: native
positions are carved but supplied normals/pigments derive from pre-carve
production mountains. Reuse production mountain palette and analytic-slope/
face-normal blend on carved faces only, using the final shared native
surface. Other faces retain original shading; no C++ or new material code.
Flag is opt-in flat hydrology only; default and spherical are unchanged.

## Measured export (not native rendering)

| Seed | Height vertices restored (duplicated per face) | Max relief regained | Median angle to triangle plane normal: earlier → candidate | Added rocks |
| --- | ---: | ---: | ---: | ---: |
| 123 | 7,140 | 5.41 m | 62.76° → 6.93° | 0 |
| 456 | 6,072 | 4.19 m | 57.90° → 6.76° | 1 |
| 789 | 5,586 | 4.32 m | 56.10° → 7.46° | 3 |

Both sources narrow from 2.40 to 1.32 m (45%); river centerline/water heights,
terrain XY and all indices exactly retained, downstream profile unchanged
(ray-traced bank height varies <4 mm after taper). Other response fields
unchanged except UUID, terrain, rivers, and four additional previously
excluded decorative rocks. Structures, roads, vegetation, engine legal
actions and topology unchanged. Flag off with hydrology/contact on matches
previous entire response except UUID.

Across three seeds per comparison 17,631 sampled water positions, 17,523
terrain hits, zero terrain >2 cm above water; 1,848 bank hits, zero absolute
bank gaps >20 cm. No hits near mouths use existing fallback. Sampled proof
only; not exhaustive intersection, native collision, frame time or artistic
approval. See geometry-proof.json for exact export hashes and metrics.
Blender matched island and headwater views render actual exported positions,
indices, pigments and mountain normals, identical water/soil proxies; omit
vegetation, assets and HUD. Improvement is incremental: retained crest mass,
narrower source and more consistent valley lighting, but channels remain
too uniform, with coarse biome/coast transitions. No playable/AAA claim.

Image-generation unavailable (prior usage limit); reuse Art Bible and actual
native strategic frame. Future paintover brief: preserve camera, landmass,
hex topology, river courses, roads and settlements; soften foothill/meadow
transitions, articulate narrow rocky spring and slope-driven whitewater
using production Three.js rapid/cascade thresholds, preserve broad blue-teal
downstream water and clear crossings. Art target only.

## Reproduce and next native check

After dependencies install, start existing bridge with
HEX_HYDROLOGY=1 HEX_RIVER_BANK_CONTACT=1; for candidate add
HEX_HEADWATER_COMPOSITION=1. POST /session with
{"mode":"tradersBarbarians","scenario":"rivers","seed":123,"radius":3,"terrain":true,"interactiveSetup":true}
and repeat seeds 456,789. On Linux if normal launcher fails package
resolution, use bundled esbuild node ESM path in riverbank runbook.
Server loopback only. Run Blender -b -t 4 --python verify_headwaters.py --
BASE_JSON STUDY_JSON and Blender -b -t 6 --python preview_headwaters.py --
BASE_123_JSON OUT before, then STUDY_123_JSON OUT after.

On authorized Unreal Mac, after existing access diagnostic, use same
executable, seed, camera, materials and environment. A) prior hydrology and
bank contact (same imported stone if chosen), B) same + headwater flag,
A2) repeat prior. Restart only bridge between flags, record exact environment
and session export hashes. Capture strategic first with capture-standard.py
--seed 123 --modes tradersBarbarians --scenario rivers --suffix -headwater-A
then B and A2; only use --river-bank stone if imported/resolved on all legs.
Ground/bridge clearance, collision and timing guards after strategic review;
repeat another seed if 123 passes. No default adoption until actual matched
native evidence and human creative approval.

Dec 25 local evidence: 24 deterministic tests passed (incl mountain, native
terrain/roads/vegetation, regional projection, standard maps and shared
geographical layers); all seven workspace TypeScript typechecks passed.
Three serial warmed HTTP seed-123 requests per flag on same Linux CPU:
median 6.029→6.373 s (+0.344 s, +5.7% including geometry, serialization and
transfer). Responses 18,495,414→18,360,819 bytes; no native frame-time claim.
Matched local Rivers seed-123 command smoke completed first turn in seven
human commands on both bridge variants; status, actions, targets, choices
and commands matched every step. This does not replace native gameplay
or full-match verification.
