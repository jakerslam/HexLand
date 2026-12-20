# Locked strategic visual review

Reviewed [original](references/cities-knights-123/strategic-original.png), [implemented](references/cities-knights-123/strategic-implemented.png) and the [art target](references/cities-knights-123/strategic-target.png) by eye.

The locked capture manifests report seed 123, the developed Cities & Knights Knight movement fixture, the same state hash, 1280 × 800 orthographic viewport, camera transform and width, day with clouds disabled. The locked after run adds `-HexReferenceWheat`. Both report a dirty working tree at commit c123357, so the commit alone cannot reproduce the captures.

| Area | Before | After | Target gap |
| --- | --- | --- | --- |
| Wheat | Thin, sparse rows | Wider, brighter golden heads make the crop area more legible | Target has continuous, rich golden coverage and stronger volume. |
| Forest | Angular crowns and open gaps | Essentially unchanged | Target has varied broadleaf crowns, understory and much fuller coverage. |
| Mountains and clay | Gray smooth ridges and smooth clay slopes | Essentially unchanged | Target has crisp layered strata and rock detail. |
| Coast and water | Soft bright halo, fine repeating surface | Essentially unchanged | Target has distinct surf, wavelets and directional highlights. |
| Buildings and labels | Small readable markers and bright roofs | Essentially unchanged | Target has stronger crafted detail and contact shading. |

The wheat is a visible local improvement. The wider heads create a fuller golden mass, but repeated diamond shapes and dark gaps produce a patterned look, especially near the lower right field. The field edges remain abrupt and the target has softer, more organic grain and richer volume. The target is a painted reference with different framing and resolution, so it is a qualitative art guide. The captures provide no evidence of ground-level improvement. The [current ground capture](references/cities-knights-123/ground-implemented.png) is unchanged in this pass and retains oversized grass, flat rock faces and weak ground contact. The historical ground target has no matching recorded camera transform.

## Scorecard

The following integration estimates use a 0–5 scale. The independent review
above supplies the visual findings. These are qualitative judgments.

| Dimension | Before | After | Evidence |
| --- | ---: | ---: | --- |
| Technical completeness | 3 | 3 | Existing pipeline plus an opt-in crop variant |
| Target fidelity | 2 | 2.5 | Fuller golden field, visible repetition |
| Improvement over previous build | 0 | 2 | Local crop change only |
| Artistic cohesion | 2.5 | 2.5 | Other biome and material gaps remain |
| Ground-level quality | 2 | 2 | No ground-level changes |
| Strategic readability | 3 | 3.5 | Wheat reads more clearly |
| Performance | Unmeasured | Unmeasured | Same prototype triangle and plant counts, no matched timing run |

The reference target remains unapproved. A subsequent pass should prioritize
ground contact and varied vegetation before additional isolated detail.
