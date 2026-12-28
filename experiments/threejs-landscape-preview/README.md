# Playable natural landscape profile study

This development-only preview exposes Terrain Studio's existing `natural` transition profile in actual gameplay via `?landscapeBlendPreview=1`. Classic remains the default (including alpha); the existing amount slider scales each profile's width and zero disables the organic transition. No world topology, elevation, rules, graphics settings, save schema, new assets or dependencies change.

**Art target:** [existing environment concept](../../docs/art-bible/visual-excellence-island-concept.md), particularly the soft field/forest margins and foothill integration. This is a presentation candidate, not a new mountain model or an approved art direction. Reuse the existing organic pigment sampler, terrain influence field and woodland placement rather than inventing a competing material or acquiring unrelated models. Preserve actual roads, port positions, resource terrain and settlement layout.

## Reproduction

From the repo root with installed workspace dependencies and a development build:

```sh
export HEX_CAPTURE_OUT=/tmp/hexland-playable-landscape
export HEX_RELEASE_VERSION=0.1.0 # only for a shallow local checkout
node --import tsx experiments/threejs-landscape-preview/playable-fixtures.mts
pnpm --filter @hexlands/web build
pnpm --filter @hexlands/web exec vite preview --host 127.0.0.1 --port 4180 --strictPort
```

In another terminal set the same output directory and `CHROMIUM_PATH` to the installed Chromium. The harness is adapted from the prior harvest preview's actual game harness; it loads a synthetic later-round Classic save through Load Game, fixes light/weather and graphics, then captures the real board. It pauses paced rAF for screenshot readback in software WebGL; **do not interpret timing counters as performance**.

```sh
node experiments/threejs-landscape-preview/capture-playable.mjs 123 0 seed123-base strategic
node experiments/threejs-landscape-preview/capture-playable.mjs 123 1 seed123-natural strategic
node experiments/threejs-landscape-preview/capture-playable.mjs 123 0 seed123-repeat strategic
# Repeat on seed 789, and use mobile / close as the last argument.
node --import tsx experiments/threejs-landscape-preview/playable-actions.mjs 123 1 action-desktop full desktop
node --import tsx experiments/threejs-landscape-preview/playable-actions.mjs 789 1 action-mobile reduced mobile
```

Check the saved world/state SHA, renderer counters, console errors and actual action results. Seed 123 at the same camera was 1,157,331 -> 1,156,534 triangles, seed 789 1,152,447 -> 1,154,476; draw calls unchanged. These are negligible triangle-count differences, not FPS gains. Optical changes are localized: softer border pigmentation and slightly changed tree silhouettes, rather than a wholesale mountain-shape improvement. No ground-level exploration or physical GPU claim. Human creative comparison and physical frame pacing are still required before replacing the approved default.
