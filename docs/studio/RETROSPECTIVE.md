# Woodland session retrospective

## 1. What accelerated development?

Reusing the native PCG graph, source-derived variants and locked camera capture
made it possible to compare authored and procedural environments without
changing the gameplay graph. The two saved PCG regions were reloaded and
checked for instance counts.

## 2. What consumed time?

The first close camera hid the woodland behind buildings. The rejected capture
is retained in the evidence folder. A flat screen-space impression from a
single view also obscured ground-contact defects. These are observations from
this session, not measured productivity savings.

## 3. Which external tools helped?

Blender batch processing produced editable variant sources. Unreal Python
import and native PCG supported repeatable placement. The generated paintover
helped communicate composition, but it shifted details and is not a runtime
reference for geometry. No paid external asset pack was required.

## 4. Which asset approach worked best?

Existing HexLand procedural source geometry was converted into reusable
variants. This preserved the source lineage and avoided introducing a new
license. The variants are shape variations of source forms, and the shrubs
still need dedicated artistic work.

## 5. Did the target help?

Yes for diagnosis. It made the missing mature framing canopy, ground texture
and contact shading visible. The target is generated artwork, so its geometry
and lighting cannot be treated as an exact specification.

## 6. What did independent review find?

The first pass added vegetation but read as sparse saplings. Path edges were
straight, buildings appeared suspended and the mountain lacked visible
stratification. See [the independent review](SESSION-REVIEW.md).

## 7. What generalized?

A shared PCG graph generated and reloaded woodland in two seeded regions.
The tagged forest surface was exercised. The Blender surface exporter filters
triangles by slope, with a maximum rise of 0.45 per unit of run. Road and
building exclusion and spherical normal alignment remain unverified.

## 8. What should be permanent?

Lock the camera and environment, record the revision and asset hashes, review
both close and strategic views, and measure a sustained frame sample. Keep an
independent reviewer and retain rejected evidence.

## 9. What should be removed?

Do not use a short uncapped sample as a performance verdict or treat a
successful import as artistic approval. Avoid repeatedly documenting the same
gap without a concrete visual experiment.

## 10. What is the largest remaining visual deficiency?

Ground contact and surface richness remain the most visible gaps in the
uphill composition. The next pass should address terrain-aware foundations,
irregular paths and layered ground cover, then check other angles before
propagating the change.

Pass 6 reduced the path glare and removed the obstructing support from pass 5.
The independent review still found floating buildings, small trees and hard
path edges. The hybrid remains the default. The study is available for further
work and has not achieved the illustrated target.

Pass 7 adds visible low plants and stones to the foreground. It is a useful
incremental improvement, while building contact, mature canopy and the
illustrated material richness remain open. Procedural reuse was verified for
trees in two regions, and the new understory placement remains authored.
