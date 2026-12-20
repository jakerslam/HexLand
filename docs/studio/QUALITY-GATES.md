# Quality gates

## Functional

Build the relevant native target, run affected deterministic tests and verify
actual saved assets reload. For gameplay changes, use the authoritative engine
and check invalid actions leave state unchanged.

## Visual

Record map, seed, source commit, dirty status, camera, projection, viewport,
lighting, renderer settings and image hash. Match cameras and settings before
claiming a controlled comparison. Keep originals and paintovers distinct.
Review actual gameplay-scale and ground-level captures. Reject regressions in
composition, contact, readability or material cohesion. Human approval is
required to replace approved visuals.

## Performance

Use the same hardware, viewport, frame cap and camera. Warm up first and
measure at least 15 seconds where practical. Report p50, p95, p99, sample count,
memory and any missing GPU measurements. Short samples and software rendering
cannot establish sustained hardware performance.

## Shipping

Preserve previous maps and production behavior. Verify the result from the
committed checkpoint and push the authorized branch. Record remaining gaps.
