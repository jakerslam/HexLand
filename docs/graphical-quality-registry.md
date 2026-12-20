# Graphical quality registry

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

## Unreal woodland study

The [locked baseline](studio/evidence/ground-before.png) and
[pass 7 candidate](studio/evidence/ground-pass7.png) use matched native camera
settings. Low foliage and stone clusters improve foreground variation.
The [independent review](studio/SESSION-REVIEW.md) records remaining building
contact and canopy deficiencies. The candidate remains experimental pending
human creative approval. See the [native glide](studio/evidence/woodland-ground-glide-v7.mp4)
and [performance measurements](studio/METRICS.md).
