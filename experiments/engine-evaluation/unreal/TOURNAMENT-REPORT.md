# Unreal capability tournament

## Result

The hybrid island is the preferred visual direction. It retains recognizable
HexLand landmarks while using a licensed medieval kit and native Unreal
lighting, movement and rendering. The native island is a useful alternative.
Neither reaches the ground-level artistic target yet. This is an isolated
experiment, and the Three.js production client remains unchanged.

## Launch

From the repository root, run
`experiments/engine-evaluation/unreal/tournament/launch.sh hybrid`
or replace `hybrid` with `native`. Set `UNREAL_EDITOR` to the editor executable
if it differs from the Mac installation in the script. Build HexLandLabEditor
first. In either island, use WASD and mouse to move and look, Shift to run,
Space to jump, V to transition to the overview, and N for night. E interacts
with a nearby villager, Q cycles demo equipment and R uses a healing tonic.
The RPG demonstration is isolated from authoritative HexLand state.

The separate `/Game/Tournament/PCG/Island_PCG_Demo` editor map demonstrates
native PCG on an exported authoritative Classic region. It is a placement
study and does not implement a playable Classic match. Run
`Content/Python/verify_tournament_pcg.py` through Unreal's full editor Python
execution to verify saved instances. The saved map reloaded with 8 single A,
10 single B and 3 medium tree groups, all using the same forest-filtered graph.

## Runtime evidence

[Native aerial](tournament/evidence/native-aerial.png) ·
[Village](tournament/evidence/native-village.png) ·
[Forest](tournament/evidence/native-forest.png) ·
[Mountain](tournament/evidence/native-mountain.png) ·
[Harbor](tournament/evidence/native-harbor.png) ·
[Night](tournament/evidence/native-night.png) ·
[Walk recording](tournament/evidence/native-walk.mp4)

[Hybrid aerial](tournament/evidence/hybrid-aerial.png) ·
[Village](tournament/evidence/hybrid-village.png) ·
[Forest](tournament/evidence/hybrid-forest.png) ·
[Mountain](tournament/evidence/hybrid-mountain.png) ·
[Harbor](tournament/evidence/hybrid-harbor.png) ·
[Night](tournament/evidence/hybrid-night.png) ·
[Walk recording](tournament/evidence/hybrid-walk.mp4)

The clips are captured frames from the running native client, encoded by
`tournament/encode-motion.swift`. The capture script drives CharacterMovement
along a short route. The other views use fixed runtime cameras. These are
illustrative paths, not a comprehensive collision or playability test.

## Provisional tournament score

Scores are subjective 0–10 judgments. Entry A is the previous developed-board
implementation and uses a different layout. B and C share the island camera and
terrain. Development speed was not independently timed with equal budgets.
Performance scores for A are estimates. This ranking is directional.

| Criterion | Weight | A existing | B native | C hybrid |
| --- | ---: | ---: | ---: | ---: |
| Overall visual quality | 25% | 5 | 6 | 7 |
| Ground immersion | 20% | 3 | 5 | 6 |
| Artistic cohesion | 15% | 6 | 6 | 7 |
| Development speed | 15% | 8 | 7 | 7 |
| Environmental richness | 10% | 5 | 6 | 7 |
| Interactive performance | 10% | 6 | 7 | 7 |
| Integration potential | 5% | 9 | 3 | 7 |
| Weighted total | 100% | 5.50 | 5.90 | 6.75 |

## Performance

Apple M3 Pro, 14 GPU cores, Metal, 960 × 540 windowed, engine defaults,
native editor game mode. Frame delta samples from the 1–3 second window,
before screenshot capture.

| Scene | Frames | p50 | p95 | p99 |
| --- | ---: | ---: | ---: | ---: |
| Native v6 | 204 | 9.77 ms | 10.33 ms | 10.71 ms |
| Hybrid v6 | 204 | 9.84 ms | 10.26 ms | 10.50 ms |

These are short uncapped frame-delta samples, not isolated GPU timings or
sustained gameplay guarantees. No matched Three.js hardware run was made.
The wheat comparison has unchanged plant count and prototype triangle count.
Its runtime cost was not separately measured.

## Production and provenance

KayKit Medieval Hexagon Pack 1.0 by Kay Lousberg is CC0. The exact source
revision is `84fa4e91af6a88989be7c99e0891cede11f2ca38`. The included
`tournament/KayKit/LICENSE.txt` accompanies the selected FBX files and
palette. The Unreal import assigns the shared palette and a roughness material.
The hybrid reuses HexLand landmarks and characters. Original procedural
terrain, fields and grass are generated with the included Blender scripts.
Editable terrain, grass and woodland masters are in `tournament/masters`.
The woodland master retains the source geometry and packed palette for future
refinement. The validated Unreal assets import the original FBX directly.

The native PCG graph uses the region and forest-only surfaces exported from
the shared world generator. Rebuild the source through
`tournament/export_pcg_region.ts` and `tournament/build_pcg_region.py`.
The editor scripts in `Content/Python` import assets, build the island variants,
create the PCG level and verify saved instances. Creation scripts intentionally
refuse to overwrite an existing PCG level. Preserve existing maps before
regenerating. The PCG study uses seed 123 and stable logical hex IDs.

## Iteration and validation

The branch was created at 01:27 local time. The first v6 runtime captures were
ready at approximately 01:51, and the final locked comparison and PCG verification
at approximately 02:08. This roughly 41-minute wall interval includes tools,
review and retries. It is an elapsed session estimate, with no comparable
baseline for human or previous agent effort. Incremental native builds took
about 8–9 seconds in the measured runs. Full editor startup and asset import
remain the main iteration delays. The capture path now fits the camera after
possession and records its actual transform, avoiding a timing-dependent crop.

The locked fixture is `tournament/fixtures/cities-knights-123.json`. Set
`HEX_UNREAL_PROFILE_FIXTURE` to its absolute path in both the bridge and capture
shell. Run `python3 capture-standard.py --modes citiesKnights --profile-fixture
--comparison-view --orthographic` from the Unreal directory with the bridge
running. Add `--reference-wheat` for the revised crop. The override is read-only.
Run `compare-visual-lock.mjs` on the two captures to verify matching camera,
state, configuration and image hashes.

`pnpm typecheck` passed. All 34 Unreal bridge TypeScript tests passed.
The Mac native editor build passed. The native RPG smoke test passed with health
90 after the villager gift, equipment selection and GAS recovery activation.
Run `python3 tournament/test-rpg.py` from the Unreal project directory. The test
invokes the interaction directly, so pointer targeting remains unverified.
The PCG level reloaded with all three
variants. The [locked review](../../../docs/art-bible/visual-review.md) and
[reference package](../../../docs/art-bible/references/cities-knights-123/)
contain the original, target, implemented screenshot and limitations.

## Decisions

- Broken Sky keeps test routes, screenshots and completion checks close to
  implementation. Its authored content and Windows tooling need adaptation.
- Native movement, camera, PCG, instancing and Gameplay Ability System delivered
  useful demonstrations quickly. The isolated RPG component does not implement
  persistent progression or change the TypeScript rules.
- Retain the authoritative engine, topology, seeded generation, shared asset IDs
  and Three.js client. Prefer native Unreal subsystems for rendering, placement
  and movement when they pass actual visual review.
- The reference-driven wheat change improves strategic color and coverage.
  Independent review still found repeated diamond heads and dark gaps. The
  generated paintover is an artistic target and can distort labels and topology.
- Acquisition accelerated asset availability and direct import. A controlled
  production-time comparison and a full new rigging pipeline remain unverified.
- The next highest-impact issue is ground-level vegetation and contact.
  Replace oversized grass and smooth exposed rock with varied understory,
  credible foothills and path transitions, then repeat the locked review.
- PCG can consume flat hex-derived surfaces today. Spherical projection,
  runtime regeneration, large-area streaming and production integration remain
  unverified. The island itself is handcrafted and does not demonstrate parity
  with every game scenario.
- No production deployment or public release was made. Human artistic approval,
  matched GPU profiling and long traversal tests remain outstanding.
