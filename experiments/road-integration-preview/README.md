# Road integration preview

This opt-in renderer preview tests whether a wider forest road clearing makes
three-way road junctions readable beneath mature canopies and previews a
shared cobbled hub where three unoccupied roads meet. Branch runs stop at the
hub edge, which is paved once to avoid stacked stone rows. The forest pass uses
the existing `woodland.roadClearance` setting at its supported maximum (0.25).
The production default remains unchanged. Start the development build with
`?roadIntegrationPreview=1` to see the preview in the Art Studio or playable
web client.

Reconciled base: `1cc981b3aba1c2bdc6d2ee073ea8251f06f1f91e` (merged landscape
and harvest previews). Candidate source: `64316162621acf8978db28274de916db0802f247`.

## Matched render evidence

All three images use the Art Studio's production Three.js renderer, seed
42851, the same branch-junction fixture, camera and 1440 × 1000 desktop
viewport. The return capture omits the preview flag.

| A/B/A · Art Studio | Render |
| --- | --- |
| A · baseline | ![Baseline three-way branch with canopy covering the shared junction](evidence/baseline.png) |
| B · preview | ![Preview branch with a clear shared junction](evidence/preview.png) |
| A · baseline returned | ![Returned baseline three-way branch](evidence/baseline-return.png) |

The preview clears the mature tree at the junction and replaces the overlapping
three-road center with a single round paving hub. Road width, seed, terrain,
connection IDs, ownership, placement targets and gameplay rules stay the same. This is
rendered Art Studio evidence, not a physical GPU performance measurement.

## Playable game evidence

The same candidate flag was checked in the actual game view on a legal
engine-generated seed-42851 Classic save (`playing` / `actions`, 10 roads, one
forest-side settlement). The A/B/A captures share world hash
`330e0d011fd7b278c6f2c4c5162c93d40b182fd777c3e7374c884b0ba7213fe7` and state
hash `b36b2833ab2d4745d842dcc4e03fe3671da7c637d461c79338f91cf5c6e0bafb`.

| A/B/A · actual gameplay | Render |
| --- | --- |
| A · baseline | ![Playable Classic board baseline](evidence/game-baseline.png) |
| B · preview | ![Playable Classic board with clearer road clearances](evidence/game-preview.png) |
| A · baseline returned | ![Playable Classic board returned to baseline](evidence/game-baseline-return.png) |

On that save, a legal road was placed through the real Build → Build Road
controls and the renderer's canonical target picker. The resulting saved state
hash exactly matched the engine `dispatch` oracle; clicking that same target a
second time left the state hash unchanged. The action view is
`evidence/game-road-placement-action.png`. The test fixture grants the active
player road resources after legal setup so it can exercise a road placement;
it does not change production game rules.

The captures use local headless Chrome with software WebGL. They confirm actual
Three.js gameplay rendering and state behavior, but do not establish physical
GPU performance, mobile quality, or creative approval. Exact candidate metadata
and action hashes are recorded in [current-candidate.json](evidence/current-candidate.json).

## Validation

- `pnpm -r typecheck` passed across all seven workspace packages.
- `pnpm -r build` passed across all seven workspace packages.
- 207 deterministic repository test modules passed with Node's test runner on
  the current candidate. The road geometry module also passed its focused run.
- The local Chrome captures reported no page errors and returned to the
  baseline appearance in A/B/A on the reconciled candidate.
- The legal road placement matched its engine oracle; a repeated placement
  left authoritative state unchanged.
- A focused `roadGeometry.test.ts` check covers arched river decks and the
  canonical shared hub at a three-road junction.
- `pnpm -r typecheck` and `pnpm -r build` passed on the candidate; Vite emitted
  the existing >500 kB chunk advisory.
- Creative review remains pending. Do not enable the preview by default until
  gameplay views and road/settlement/bridge integration are reviewed.
