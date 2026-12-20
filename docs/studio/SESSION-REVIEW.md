# Independent ground view review

The [before](evidence/ground-before.png), [pass one](evidence/ground-pass1.png)
and [target illustration](evidence/ground-target.png) share the uphill composition.
The target is generated artwork and provides artistic direction. The two runtime
manifests record the same camera position, rotation, field of view and viewport.
This review covers the authored island, not every generated game board.

## 1. What improved?

Pass one introduces visible tree silhouettes around the lower slope and
scattered vegetation beside the approach. The scene has more signs of woodland
than the baseline. Most trees appear as isolated small saplings.

## 2. What still differs from the target?

The target frames the village with mature crowns at the left and right edges.
Its ground has fine foliage, irregular dirt, stones and varied contact shading.
The runtime foreground remains smooth, the path has straight boundaries and
several houses appear suspended above the slope. The mountain reads as a smooth
mass rather than exposed layers of rock. Building materials remain flat.

## 3. What causes the vegetation gap?

The study places trees in seeded clusters and normalizes each source mesh to a
requested size. The 6 to 11 metre trees in the distant stands do not provide
canopy framing in this camera. Shrubs and ground cover reuse scaled tree forms.
Their visual density is insufficient in the foreground. Place mature trees
around the edges of this view while preserving road and building clearances,
then inspect other angles for overlap.

## 4. What should change next?

Prioritize mature canopy framing and layered ground cover. Then address
building foundations and the sharp path boundary. Improve cliff strata and
material variation after checking the scene at a strategic distance. Keep the
existing view and lighting locked for each comparison.

## 5. What did it cost?

The single 15 second samples show p50 20.72 ms before and 21.14 ms after,
p95 21.92 ms before and 22.89 ms after, and p99 22.80 ms before and 25.08 ms
after. Process physical memory was approximately 6.72 and 6.76 GB respectively.
These are wall-clock frame intervals with a 60 FPS cap. Repeat trials are
needed to separate the change from normal variance. GPU timings are absent.

## 6. Is this ready to replace the approved view?

The study is a useful partial change. The target's canopy, ground contact,
material richness and warm lighting remain ahead. Retain the isolated study
until a matched capture and human art review support promotion.

## 7. What should be checked before propagation?

Review a second ground angle and the strategic overview. Check terrain contact,
road clearance and building visibility. Repeat matched performance captures
and inspect generated regions with different seeds before applying the same
placement rules broadly. The authored scene alone cannot establish procedural
placement quality.

## Pass two

The [second capture](evidence/ground-pass2.png) retains the same composition.
The approach now has conspicuous square steps along both edges. This is a
regression from the straight path in pass one. The small trees remain isolated
and the tower and houses still appear suspended over the slope. Reject the
path treatment for promotion. A continuous path boundary and grounded
foundations warrant separate changes and matched captures.

## Pass three

The [third capture](evidence/ground-pass3.png) removes the square steps from the
path boundary. Its bright reflective foreground now obscures the intended dirt
appearance. The canopy and building contact remain unresolved. Reject the path
material for promotion and inspect roughness, specular response and normals
under the locked sun. Review the next capture at the same angle.

## Pass five

The [fifth capture](evidence/ground-pass5.png) has visible tree canopy at the
frame edges, improving the framing slightly. The large flat gray foundation
blocks the center of the village. The path is now matte enough to read as ground,
but its high contrast repeating texture resembles coarse cobbles. Reject the
foundation geometry and path surface. The target retains visible timber and
stone under each building and uses softer, irregular dirt.

## Pass six and promotion decision

The [sixth capture](evidence/ground-pass6.png) removes the obstructing gray wall
and reduces path contrast. The path is readable and its curved outline is an
improvement over the baseline. It remains smooth with hard edges and little
visible dirt detail. The houses still appear suspended, and the few leaves at
the frame edges provide much less canopy than the target illustration. Small
isolated trees do not establish the target's mature woodland.

Keep this as an isolated study. The path treatment is a useful candidate for
further refinement, while building contact and woodland framing remain open.
A matched strategic view and human artistic review are needed before promotion.

## Pass seven

The [seventh capture](evidence/ground-pass7.png) adds visible undergrowth and
small rock clusters along the slope. This improves foreground variety over
pass six and the baseline. Some patches are dark and repeated, and the bright
ground still has a glossy appearance. The houses retain visible gaps beneath
them and mature canopy framing remains limited.

Retain pass seven as an experimental candidate. Review the strategic view and
other ground angles before considering promotion. Building contact and ground
roughness are the next visible issues.

## Pass seven

The independent review of [pass seven](evidence/ground-pass7.png) found
useful layered undergrowth and small rock clusters compared with pass six and
the baseline. Some clumps look uniform and the grass remains bright and
glossy. Building contact and mature canopy remain unresolved. Retain pass
seven as an isolated candidate.

The [strategic view](evidence/v7-aerial.png) and [forest view](evidence/v7-forest.png)
show the same authored map at other angles. The forest view still has
repetitive crowns and sparse ground contact. Neither view establishes
procedural placement quality or approval for the production client.
