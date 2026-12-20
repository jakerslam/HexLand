# Cities & Knights · seed 123

The original images are current Unreal runtime captures of the developed
Knight movement fixture, seed 123, with adjacent manifests recording camera
transforms, state hashes and world settings. Ground presentation was unchanged.
The target-source images preserve the historical captures actually supplied to
image generation. Their older manifests lack actual camera transforms.

The targets are generated paintovers of the historical target-source images. They are artistic
specifications, not screenshots or approved gameplay data. They preserve the
broad composition but can shift labels, coastline details and object placement.
Never use their altered labels or geometry as game data.

## Generation brief

Strategic target: preserve the camera, board layout, settlement positions,
coastline, visible markers and perspective. Make the miniature fantasy world
feel handcrafted, with dense golden wheat rows, varied overlapping forest crowns,
layered clay terraces, readable stone ridges, warm architectural details and
coastal foam. Keep resource markers readable and preserve the strategic view.

Ground target: preserve the camera and spatial composition of the village,
forest and mountain. Improve natural ground contact, timber and stone materials,
layered foliage, mountain rock faces, warm sunlight and soft shadows. Keep the
same whimsical miniature civilization identity as the strategic image.

## Review history

The first implementation focuses on strategic wheat coverage. The ground-level
image remains a target for later work. See the adjacent implemented captures
and [visual review](../../visual-review.md) for status and limitations.

The [Three.js reference](three-reference.png) comes from the matched-fixture
comparison with its own capture metadata. Its camera projection differs from
Unreal, so it is useful for qualitative review and not pixel comparison.

The read-only fixture used by the locked captures is
`experiments/engine-evaluation/unreal/tournament/fixtures/cities-knights-123.json`.
See the tournament report for capture and validation commands.
