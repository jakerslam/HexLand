# Living World Phase I

## Implemented

- Ambient view pauses AI and automatic turns, hides the HUD and provides fullscreen, gentle orbit, saved viewpoints, a bounded camera tour and following for visible boats and the bandit boss. Manual pointer input stops a tour or follow.
- Seeded clover, woodland litter, butterflies, small woodland birds, rabbits and nighttime fireflies are presentation only. Wildlife respects undiscovered tiles and reduced motion.
- Settlement crates, barrels, benches and flower boxes use batched geometry and avoid roads and neighboring structures. Editable Blender sources and individual GLB exports are available in `assets/blender/hexland-settlement-details.blend` and `apps/web/public/assets/buildings/settlement-details/`. The runtime uses matching lightweight procedural geometry. Regenerate with `scripts/blender/build-settlement-details.py`.
- Residents can follow short road segments. River surfaces have moving highlights and seabed shading varies between sandy and rocky coast.
- Lighting scene presets include morning, midday, overcast, rainfall, golden hour, twilight, night and storm. Weather and lighting remain independently adjustable.
- River ambience joins the existing environmental mix. Expansion resources remain below standard resources with their counts to the left.

## Verification

The full automated suite and GitHub validation passed, including the new lifecycle tests. Type checking and the alpha build passed. The [browser evidence](evidence/living-world-phase1/) covers Classic and Rivers with eight structures each, night lighting, camera tours and follow controls. These are headless Chromium screenshots using software graphics. Run `node --import tsx scripts/living-world-phase1-check.mjs` against a local server to repeat. Set `HEX_URL`, `CHROMIUM_PATH` and `LIVING_WORLD_EVIDENCE` as needed.

The endurance runner `scripts/living-world-endurance.mjs` samples animation frame intervals, JavaScript heap and DOM counts during ambient view. Use a production preview to avoid development-server reloads. Set `AMBIENT_MINUTES` for duration and `HEX_URL` for the preview URL. It does not measure physical GPU utilization or audio device performance. A [30-minute production-preview run](evidence/living-world-phase1/endurance.json) completed with 60 samples, no browser errors and approximately 60 animation callbacks per second. Heap and listener counts fluctuated during the run. This measurement does not establish physical rendering throughput.

## Remaining limitations

The technical implementation includes the refinements described below. Final creative approval, a human listening and relaxation review, and physical-device performance measurements remain outstanding. These cannot be established by automated screenshots or software rendering alone.

## Refinement pass

- Clustered landscape details now include fallen boughs, mushrooms, meadow flowers, dry scrub and field stones. Placement is deterministic, avoids occupied footprints and roads, and excludes concealed tiles.
- Deer and settlement hens use bounded, shared instanced geometry and intermittent movement. Reduced motion stops their movement. Their placement and animation have no gameplay effect.
- The editable settlement detail library now contains 20 collections. Regenerate the Blender source and individual GLBs with `/Applications/Blender.app/Contents/MacOS/Blender -b -P scripts/blender/build-settlement-details.py`. The runtime uses lightweight procedural counterparts for crates, barrels, benches, planters, firewood, stalls, gardens and lanterns.
- Trade wagons and merchant trains now animate along their presentation journeys with distance-based wheel rotation and synchronized draft-horse gait. The authoritative transport state remains unchanged.
- Construction feedback distinguishes infrastructure and building work, with staged material handling and completion.
- Gameplay music pauses for a randomized 18–30 seconds between passages. Menu music retains its existing restart behavior.
- The Environment Lab includes 18 named golden-scene fixtures with fixed seeds, lighting and weather settings. `scripts/living-world-golden-check.mjs` captures the production renderer. Set `HEX_URL`, `CHROMIUM_PATH` and `LIVING_WORLD_EVIDENCE` as needed. `GOLDEN_SCENES` optionally filters names separated by a vertical bar.

## Remaining limitations after refinement

The added settlement GLBs are editable originals. Runtime counterparts are simplified and do not cover every exported prop. Wildlife uses lightweight whole-body motion and does not yet have individually articulated gaits. The full requested shoreline, river, roof runoff, spatial audio and architectural craftsmanship pass remains incomplete. Human review of artistic quality, motion and sound remains necessary. Browser screenshots and software-rendered frame callbacks do not establish physical-device performance or subjective comfort.

The Environment Lab also exposes a golden-scene world seed, vegetation density and detail, and deer and hen density. Low and medium graphics presets reduce landscape-detail and wildlife instance counts. The shared camera sample adjusts procedural woodland, coast and settlement ambience to nearby visible terrain. River banks include instanced reeds and stones, with floating leaves following the river curve.

The [refinement evidence](evidence/living-world-refinement/) includes 18 scene captures, the 18-scene browser report, a five-minute software-rendered ambient run and deterministic victory smoke tests across all five modes. The endurance run used the build immediately before the final river, audio perspective and density controls. Frame callbacks are not a GPU throughput measurement. The latest smoke test covers three seeds per mode and all five Explorers & Pirates scenarios, for 27 completed games.

Shorelines now add seeded underwater stone clusters along the canonical coast contour, with denser formations on rocky terrain and sparse sand-colored pebbles on softer shores. Small driftwood pieces follow the same attenuated wave sample as vessels. These details are presentation-only and use the fog-safe world supplied to the ocean renderer.

The evidence directory also includes eight-second [river](evidence/living-world-refinement/river-valley.webm) and [storm](evidence/living-world-refinement/storm-approaching-an-island.webm) canvas recordings. Recreate them with `scripts/living-world-record.mjs` against the development server. The recorded clips contain renderer output without audio.

## Roof runoff refinement

Rain now produces a single batched layer of falling drops at roof eaves extracted
from the runtime village and city meshes. Local atmospheric samples control
intensity, with a gradual transition and no runoff in reduced-motion mode.
The effect follows building transforms and retains its buffers when unrelated
entities change. Regenerate anchors with
`/Applications/Blender.app/Contents/MacOS/Blender -b -P scripts/blender/extract-roof-eaves.py`.
Placement and lifecycle are covered by `roofRunoff.test.ts`. Visual approval
under different camera distances remains part of the artistic review.

Roof materials now receive scale-aware tile shading and gradually become darker
and smoother during rain. The shader shares one wetness value per world view
and fades fine tile detail at distance. The [roof comparison](evidence/living-world-roof/)
shows the actual village GLB in an isolated Three.js inspection scene at the
same camera and lighting. The after image includes wetness. This inspection
does not replace full gameplay-scale art review.

Ambient woodland, coast, settlement and river layers now pan with the camera's
bearing and nearby visible sources. River ambience fades with distance and
zoom, and concealed tiles contribute no sound. The shared audio context
smooths both gain and stereo position. Individual one-shot recordings retain
their existing playback behavior. Directional sampling and concealment are
covered by `scripts/audio-perspective.test.mjs`.

Deer and hens now use shared vertex joint pivots for alternating leg motion and
head movement, with stable per-instance phases. Their bodies remain instanced.
The deer has a continuous tapered torso, flank markings, hoof shapes and
branched antlers. The [wildlife inspection](evidence/living-world-wildlife/)
includes an isolated production-mesh image and five-second motion clip.
Full gameplay-scale movement and habitat behavior still need human review.

River currents now use the elevation difference along each authored course to
orient flow and shade steeper sections with animated crests. Small foam flecks
are batched and follow the sampled surface. Reduced motion disables moving
flecks and freezes the current. The existing terrain does not provide a
canonical waterfall drop, so no artificial falls are placed. Shader compilation
was checked in an isolated Chromium scene and slope data is covered by tests.

Close-up buildings now have surface-aligned timber window frames and hinged
shutters derived from the authored window panels. They are shared per building
type and hidden at strategic zoom. The [inspection image](evidence/living-world-roof/joinery.png)
uses the production village mesh.

Farmland now reserves small clearings along exposed field boundaries for
bundled sheaves and a rake. The same seeded placement determines crop clearance
and the batched props, while roads and buildings remain unobstructed.

Mountain surfaces blend sampled terrain normals with a small amount of face
normal, reducing stretched triangular lighting on ridges. Mine portals are
placed on outward slopes clear of buildings and roads, with downhill-graded
tracks. Clay regions can contain brick kilns and drying stacks in clear working
yards. Nearby rubble is excluded from both work areas. The
[mine](evidence/living-world-roof/mine.png) and
[brickworks](evidence/living-world-roof/brickworks.png) images show the
production terrain layers in isolated inspection scenes.

## Woodland and production feedback

Woodland colonies now mix fern fronds, moss, exposed roots and occasional
fallen boughs. The [close-up](evidence/living-world-roof/woodland.png) shows the
production geometry in an isolated inspection scene.

Resource gains with a known visible source now produce short, restrained
source accents synchronized with the existing inventory flights. They use one
bounded instanced mesh, respect concealed tiles and reduced motion, and do not
change resource accounting. The renderer test covers timing, limits, concealment
and disposal.

## Golden scene evidence

All 18 named golden scenes have captured images in the refinement evidence
directory. These captures precede the latest mine, roof and woodland refinements;
use the individual close-up evidence for those changes. The golden-scene browser
script can regenerate the collection against a running development instance.

## Endurance instrumentation

Set `AMBIENT_RENDER_PROBE=1` to include opt-in WebGL draw submissions,
triangle estimates and live buffer/texture counts in endurance samples.
The probe wraps graphics API calls and adds overhead, so compare results with
the same probe setting. Counts include shadow passes. CDP task and script
durations are also recorded. Browser audio is disabled in this automated run.

## Sixty-minute ambient run

The [production-preview endurance report](evidence/living-world-refinement/ambient-60-minute.json)
contains 102 samples over 3,601 seconds, with no browser errors. It used the
low preset and software-rendered headless Chromium on the build preceding the
mine, roof and woodland refinements. The median sampled callback rate was
0.48 FPS. Heap was approximately 36 MB at the first sample and 65 MB at the
last. These endpoints do not establish a memory leak or physical GPU
performance. Audio was disabled, so this run does not establish listening
comfort. A return to gameplay succeeded at the end.

The 30-minute human relaxation review and final artistic approval remain
outstanding. Existing recordings show representative short clips.

## Shoreline refinement

Beach width and sediment now vary along the canonical coast, with narrower
stone-colored shores beside clay and mountains. The outer beach mesh fades
into the ocean and the water distance field uses the same varying width.
Foam is restrained on rocky coasts. Navigation retains the maximum beach
clearance. The [coast captures](evidence/living-world-coasts/) show the
updated sandy and rocky scenes. The earlier [golden scenes](evidence/living-world-refinement/)
provide the preceding visual reference. The golden-scene runner now opens the
development Environment Lab directly and skips the cinematic menu.

## Local wildlife reactions

Recent pointer movement and taps can briefly turn and displace nearby rabbits,
deer and hens. The response decays over 1.6 seconds, stays within the original
tile and respects reduced motion. Wildlife remains presentation-only. Unit tests
cover radius, displacement bounds, decay and clearing. A Chromium Environment
Lab capture completed without shader errors.

## Ground pointer responses

Forest movement lifts a few folded leaves and desert movement disturbs a
small amount of sand. Both use a shared bounded pool with wind and age-based
decay, and stop when reduced motion is enabled. Concealed terrain never
emits particles. The [leaf close-up](evidence/living-world-interactions/leaf-disturbance.png)
shows the production particle geometry in an isolated Three.js scene.

## Water around docks

Visible port docks now have a shared, wave-following water-contact layer.
Its subtle broken glints follow the dock footprint and shared wind direction.
The [shader inspection](evidence/living-world-coasts/pier-water.png) uses a
simple dock proxy. The layer is bounded to 32 ports and respects concealed
terrain. Tests cover placement, height sampling and disposal.

## Rain on terrain

The shared weather field now drives a spatial dampness texture for terrain.
Ground darkens and becomes smoother as rain accumulates, then dries gradually.
The shader retains the existing organic surface shading and skips water tiles.
The [matched dry and wet inspection](evidence/living-world-interactions/)
uses the production organic material on a single tile. A browser shader check
and unit test cover the material hook and wetness lifecycle.

## Concealed terrain and underwater presentation

Undiscovered tiles use a neutral water presentation until revealed. Shore props
are excluded from concealed hexes, including their geometry margins. Fish swim
below the waterline and dock decks, and fishing labels use the same screen-space
style and scale as ordinary production numbers. The live menu coast also hosts
decorative swimming shoals. The startup loading screen remains unchanged.

## Ambient lifecycle measurements

The [five-minute audio probe](evidence/living-world-refinement/ambient-audio-5-minute.json)
recorded one audio context and five started sources throughout nine samples with
no browser errors. The [three-transition probe](evidence/living-world-refinement/ambient-lifecycle.json)
retained 33 textures and recorded 1,224–1,229 buffers. These are headless
software-rendered measurements from the preceding build, around one FPS, and do
not establish physical-device performance or listening quality.

## Foothills and shore wildlife

Mountain aprons now use a dark pine-green forest floor, blending into exposed
rock on steep slopes. Small instanced pines cluster along the low ground.
The [dark pine-floor preview](evidence/living-world-mountains/dark-pine-foothills.png)
can be compared with the [earlier light ground](evidence/living-world-mountains/green-foothills.png).
Shore ducks use seeded groups
with bounded swimming paths on the shared water surface and avoid concealed
tiles and dock footprints. Ambient camera follow also supports residents,
merchant wagons and active trade caravans.

The [ambient follow browser check](evidence/living-world-refinement/ambient-follow.json)
passed in Classic and Rivers on a production preview. It selected a resident
and returned to normal viewing. The check used headless Chromium.

Small woodland birds now perch and make short flights over grassy terrain. Their wings articulate in the shared instanced shader, with daylight, fog and reduced-motion controls. A deterministic unit test and a Chromium woodland scene check passed. Individual bird motion has not received a close-up human review.

## River cascades and quality scaling

River streaks now strengthen on steep downhill reaches sampled from the shared
terrain surface, with bounded foam at transitions into gentler water. Flat
reaches retain their normal current. The woodland bird population also scales
with the wildlife setting and graphics preset. Tests cover slope response,
reduced motion, hidden terrain and population limits. A Chromium river-valley
preview passed shader checks. Individual cascade close-up motion still needs
creative review.

The protected development deployment workflow now retries the latest
successfully validated revision hourly when it has no successful deployment.
It skips already deployed revisions. Vercel's free daily deployment quota
prevented the most recent deployment attempt from completing.


## Thirty-minute ambient session

The [30-minute report](evidence/living-world-ambient-30/report.json) recorded
54 samples over 1,812 seconds with no browser errors. The run used a developed
Rivers board, low graphics and headless Chromium software rendering on the
build at 3407db0. Sampled frame rates ranged from 0.44 to 1.29 FPS. The audio
probe observed one running context and five started sources throughout.
Texture counts remained at 33. The [transition report](evidence/living-world-ambient-30/lifecycle.json)
records three returns through ambient view and gameplay with 1,252 buffers
at each transition. Screenshots at [start](evidence/living-world-ambient-30/ambient-0.jpg),
[midpoint](evidence/living-world-ambient-30/ambient-1.jpg) and
[end](evidence/living-world-ambient-30/ambient-2.jpg) show the scene over time.

The screenshots retain readable board structure, although cloud cover can
temporarily reduce number contrast. The sampled scene remained coherent.
These observations do not establish whether repeated sounds are pleasant
to listen to. Human creative approval and listening review remain open.

Settlement yards now use terrain-sensitive batches for carts, wells, troughs, hay, sacks, baskets, ceramics, clotheslines, signs, tool racks and fences. The [city preview](evidence/living-world-roof/settlement-yards.png) passed Chromium shader checks. Placement avoids roads, neighboring structures and concealed tiles. A deterministic transform and disposal test passed.

Gold-field waterfall audio now fades with camera proximity and pans with camera bearing. Hover retains its stronger cue. Concealed fields contribute no sound. The [browser check](../../scripts/waterfall-audio-browser-check.mjs) verified playback and shutdown in Chromium.

Building instances now share cloned materials within each construction stage.
This reduces duplicate material objects while keeping ownership tint and
staggered city upgrades independent. The material-sharing regression test and
desktop/mobile city inspection passed against the production preview. Frame-rate
impact has not been measured separately.

## Blocked farmland activity

Field workers pause when the robber blocks production. One worker remains
watching the field while the others recede, and activity returns smoothly when
the robber leaves. Commuters retain their road journeys. Concealed fields never
show their workers. Reduced motion applies the change immediately. Unit tests
cover these transitions, and a blocked-field production preview loaded in
Chromium without browser errors.
Field movement now checks the nearest hex directly instead of scanning every
tile for each attempted step. A regression test compares the result with the
full scan across the board and its edges.

Settlement yards now reserve walking corridors along connected roads. Crates,
barrels, seating and work-yard props avoid these approaches, including their
offset positions. Placement tests cover connected and unconnected roads.

Construction pieces now follow separate layouts for paving, timber crossings
and piers, village framing and masonry courses. Improvement work alternates
brick and stone. The plans are cached per active site. Tests cover the layouts,
and the Environment Lab construction preview rendered without shader errors.
