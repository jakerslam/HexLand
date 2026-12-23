# Lessons learned

- Native movement, PCG and editor scripting reduce bespoke infrastructure.
- A saved graph alone does not prove placement. Reload and count instances.
- Shared asset licenses do not automatically cover bundled third-party art.
- Generated targets can shift real geometry. Preserve the authoritative graph.
- Ground-level screenshots expose oversized vegetation and weak contact.
- Editor startup and import can dominate iteration time. Measure both separately.
- Native comparisons need actual camera transforms and matched renderer settings.

The [session metrics](METRICS.md) distinguish measurements from hypotheses.
- Check FBX colors, UVs and material slots after round-trip import, not only in
  the Blender source. Adding a new mesh attribute can invalidate older RNA
  layer handles; reacquire all layers before filling them.
