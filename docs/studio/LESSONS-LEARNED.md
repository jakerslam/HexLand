# Lessons learned

- Native movement, PCG and editor scripting reduce bespoke infrastructure.
- A saved graph alone does not prove placement. Reload and count instances.
- Shared asset licenses do not automatically cover bundled third-party art.
- Generated targets can shift real geometry. Preserve the authoritative graph.
- Ground-level screenshots expose oversized vegetation and weak contact.
- Editor startup and import can dominate iteration time. Measure both separately.
- Native comparisons need actual camera transforms and matched renderer settings.

The [session metrics](METRICS.md) distinguish measurements from hypotheses.

- Texturing a floating river ribbon does not solve contact. The shared analytic
  surface can differ from the exported triangles: reuse the existing geometry
  query on the actual export and measure both contact and interference. A
  water-only tangent frame does not cover the bank-only vertices.

- A strategic screenshot can suggest mountain/water intersection when the
  exported triangles have sampled clearance. Measure it before changing the
  course; retain shared centerline and gameplay. When a landform mesh changes
  only vertex heights, the original analytic-slope normals can point far
  away from the actual triangle. Recompute them only for changed terrain
  using the production shading method, then measure the disagreement.
