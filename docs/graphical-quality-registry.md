# Graphical quality registry

Use the [PVD Studio Playbook](world-art-studio.md#studio-playbook--progressive-visual-development) for new passes. Each checkpoint should record the primary discipline, target, seed, camera, viewport, lighting and weather, matched evidence, independent review, performance, development effort and remaining scenes to inspect. Keep effect toggles and approval status explicit.

## PVD checkpoint — building contact shading

Discipline 4, illumination. The study follows the existing foundation bounds and replaces the oval shadow with a rounded rectangle. The target is more even contact at building corners, using the existing shadow geometry system. The [Art Studio](world-art-studio.md) **Building contact study** toggle controls the effect.

Matched captures use seed 42851, bright daylight, reduced motion, a 1440 × 900 viewport and Low graphics. [Developed baseline](evidence/pvd-building-contact/baseline.png) · [Developed study](evidence/pvd-building-contact/study.png) · [City baseline](evidence/pvd-building-contact/city-baseline.png) · [City study](evidence/pvd-building-contact/city-study.png) · [Settings and readings](evidence/pvd-building-contact/settings.json).

The developed scene stayed at 138 draw calls and 1,002,586 triangles. CPU P95 was 6.70 ms for the baseline and 7.10 ms for the study in this single browser session. The city scene stayed at 53 calls and 105,970 triangles. These readings are capped at 60 FPS and do not establish a GPU performance difference. Development time was not measured.

Side by side inspection found the change subtle at the fitted camera. The corner improvement remains unconfirmed at strategic scale. Status is **Needs refinement** pending close views on sloped terrain and human creative review. The study remains off by default. Reproduce with `node scripts/pvd-building-contact-capture.mjs` against the local dev server on port 47863, with `CHROMIUM_PATH` set if needed.

Human creative approval is required. Scores are 0 missing, 1 placeholder,
2 prototype, 3 competent indie, 4 AA target, and 5 exceptional.
A dash means unreviewed. Scores are recorded independently and never averaged.

## Review dimensions

| Asset or system | Modeling | Silhouette | Materials | Texture | Animation | Integration | Lighting | Consistency | Readability | Performance | Approval |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Mountain ranges | — | — | — | — | — | — | — | — | — | — | Needs refinement |
| Clay formations | — | — | — | — | — | — | — | — | — | — | Unreviewed |
| Rivers and cascades | — | — | — | — | — | — | — | — | — | — | Ready for review |
| Bridges | — | — | — | — | — | — | — | — | — | — | Unreviewed |
| Lake and river ducks | — | — | — | — | — | — | — | — | — | — | Ready for review |
| Villages and cities | — | — | — | — | — | — | — | — | — | — | Unreviewed |
| Characters and vehicles | — | — | — | — | — | — | — | — | — | — | Unreviewed |
| Weather and lighting | — | — | — | — | — | — | — | — | — | — | Unreviewed |
| Music and ambience | — | — | — | — | — | — | — | — | — | — | Unreviewed |

## Review queue

- **Duck habitat** — Ordinary ducks now use lake paths and calm river reaches.
  Open ocean is excluded. Review lake edge clearance and river motion in play.
  Evidence: `packages/renderer/src/atmosphere/shoreDucks.test.ts`.
- **River banks** — Embedded gravel clusters add variation to the bank detail.
  Review at strategic and close-up distances. Evidence:
  `packages/renderer/src/riverPresentation.test.ts`.
- **Mountain connections** — Compare the restored detailed peaks and connected
  formations in Terrain Studio using identical seeds, angles and lighting.
  Preserve existing peaks until the creative director approves a replacement.
  Existing reference: [living world visual review](living-world-visual-review.md).

## Approval record

Use Unreviewed, Prototype, Needs refinement, Ready for review, Approved, or
Regression detected. Record the reviewer, date, matching before/after evidence,
and specific observations when changing an approval. Include motion recordings
for animation and water. Approved baselines remain available until an explicitly
approved replacement exists. Automated tests do not establish artistic approval.

## Remaining review work

Capture matched gameplay and studio views for geological connections, clay
valleys, bridges, settlements, wildlife, lighting and weather. Review audio on
physical speakers and benchmark on physical GPU devices. These reviews and
the AA readiness gate remain open.

## Mountain ridge comparison

[Before](evidence/aa-mountain-ridges/before.png) and
[after](evidence/aa-mountain-ridges/after.png) use the Terrain Studio mountain
range scene and strategic camera. Connected ranges now vary the orientation
of their detailed peak compositions. The prior composition remains available
through the Varied mountain ridges switch. Review the result for silhouette
and continuity before approving it. These are software-rendered stills;
close-up and motion review remain pending.

## Paintover visuals

Paintover visuals are the default for all five game modes. Turn off
**Settings → Paintover visuals** to switch to the original look. A saved
preference is carried over.

The [art direction reference](assets/concept-art/hexland-island-paintover.png)
calls for golden grain, varied woodland, terracotta sediment, slate faces,
warm daylight, and teal water with bright broken surf. The implementation
keeps the existing board, heights and coastline. It uses the existing
foliage models and placement system with more canopy and undergrowth
variation. The water still samples the same coast and uses the game's wind
and weather.

Matched Chromium captures use the same Classic seed (42851), camera, weather,
and midday lighting scene within each pair. The desktop frame is overhead.
The angled frame shows rock faces and the tree silhouettes. The mobile
capture uses a 390 × 844 viewport and Low graphics.

| View | Original | Paintover visuals |
| --- | --- | --- |
| Board | [Desktop baseline](assets/environment/paintover/baseline-desktop.png) | [Desktop paintover](assets/environment/paintover/paintover-desktop.png) |
| Angled | [Angled baseline](assets/environment/paintover/baseline-close.png) | [Angled paintover](assets/environment/paintover/paintover-close.png) |
| Mobile | [Mobile baseline](assets/environment/paintover/baseline-mobile.png) | [Mobile paintover](assets/environment/paintover/paintover-mobile.png) |

The captures use a reproducible board seed, so the arrangement of terrain
types differs from the concept screenshot. The artwork remains the target
for future work on tree silhouettes, terrain and shoreline materials.
Chromium rendered the preset on all five mode fixtures. A Classic save
was loaded and switched between looks with identical world, road, structure
and event data before and after the switch. Physical Android GPU performance
and water motion still need review.

## Ocean wildlife

Whales, whale sharks and dolphins swim below the wave surface in closed
lanes that check the visible water, shore, rocks and dock clearance. Groups
stay on their swim lanes while in view. The renderer can place new groups
after the camera moves away from their habitat. Whales and whale sharks
swim alone on wider loops where there is enough open water. They slow
further through bends. Dolphin pods have three to six. Each dolphin follows its own
track within the group's swim lane, adjusts its pace around neighbors, and
breaches on its own timer. Reduced motion holds animals at their swimming
depth.

Chromium checks used two Classic seeds at desktop and mobile camera fits.
The [original desktop](assets/environment/ocean-wildlife/desktop.png) and
[mobile](assets/environment/ocean-wildlife/mobile.png) captures show the
first version of the ocean wildlife. Physical mobile performance is
unverified.

Swimming bodies use solid shading tinted by the water, and the ocean floor
sits below their swim depth. The previous timed fades have been removed.
A Chromium playback check kept the same animals in view over 136 simulated
seconds with no ocean-floor clipping at desktop and mobile viewport sizes.

A second playback check with planar reflections enabled reproduced the
blink on reflection refreshes. The nested mirror render left its waterline
clipping plane active for the rest of the main draw. Rendering the mirror
before the main pass removed those blank frames in Chromium. The desktop
and mobile fixtures each showed one whale and one whale shark on separate
lanes alongside a dolphin pod.

### Wildlife habitats

| Wildlife | Habitat and travel |
| --- | --- |
| Deer and stags | Forest and pasture. They can walk between adjacent eligible hexes along a clear route. |
| Rabbits | Forest and pasture. They move locally around their home sites. |
| Sheep | Pasture flocks. |
| Hens | Settlement yards on pasture and farmland. |
| Woodland birds | Forest, pasture and farmland. Local flights return to their home sites. |
| Butterflies | Pasture and farmland. |
| Ducks | Inland lakes and calm river reaches. |
| Whales, whale sharks and dolphins | Open ocean away from enclosed lakes, land and docks. |
| Fish shoals | Their assigned fishing habitat, including coastal grounds and eligible lakes. |

Deer routes prefer a nearby change of biome. They avoid roads, buildings,
gold fields and concealed hexes. They stay local when there is no clear
neighboring route.

## Quaternius village props and woodland animals

Seven imported props render at existing settlement yard sites and retain
the reserved footprints. The procedural batches remain available during
loading. Animated deer and stags share existing woodland and pasture sites,
with a cap on animated rigs and the existing instanced wildlife on Low.
The imported rigs use idle, walk and gallop from their source pack.

A Chromium fixture with isolated lighting rendered all seven props and both
animal rigs. [Village props](assets/environment/quaternius/village-prop.png) ·
[Stag](assets/environment/quaternius/stag.png).

### Reflection edge seam

The moving ocean reflection can end inside the camera view. The previous
shader switched immediately from the reflection texture to the sky color
at its UV bounds, causing a straight color break across continuous waves.
The shader now blends into the sky near the edge of the reflection texture.

A Chromium fixture intentionally put the reflection edge in open water.
Temporarily disabling the planar reflection removed the seam. With the
blend enabled, the largest adjacent column brightness jump at the edge
fell from 4.95 to 0.25 on a 255-level scale.
[Before](assets/environment/water-reflection/before.png) ·
[After](assets/environment/water-reflection/after.png).

## Playable natural landscape profile preview (2026-12-28)

The development-only `?landscapeBlendPreview=1` comparison reuses the existing
Terrain Studio natural transition profile for softer forest/foothill edges.
Matched actual Classic game captures for seeds 123 and 789, a landscape
mobile emulation and a closer board view retain identical world and save
identities. Draw counts are unchanged; board triangle differences are below
0.2% in the strategic comparisons. Subtle edge integration, not new mountain
silhouettes or a demonstrated frame-rate gain. Keep the classic default and
existing art approval status. See [reproduction and limitations](../experiments/threejs-landscape-preview/README.md).
