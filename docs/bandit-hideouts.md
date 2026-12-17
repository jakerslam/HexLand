# Bandit hideouts

The robber remains a single authoritative tile in the engine. The renderer selects an original Blender-authored camp by terrain and uses a deterministic, presentation-only site search around existing structures and roads. Gold uses its own variant. The site search is best effort when the tile is crowded.

## Assets and export

The editable masters live in `assets/blender/hideouts`. The repeatable generator is `scripts/blender/build-bandit-hideouts.py`. Run it with Blender in background mode. Runtime GLBs are written to `apps/web/public/assets/hideouts`. Static geometry is batched by material only after saving the editable master. Metadata and provenance are in `assets/metadata/bandit-hideouts.json`. All geometry and materials are original project artwork.

## Runtime

`packages/renderer/src/bandits/hideout.ts` owns the shared loader, bounded source cache, camp animation, sealed cargo effect and presentation helpers. The renderer keeps the camp instance between unrelated state updates. The existing robber drag and selection logic remains in place. Relocation uses staggered component lowering and restoration, with actors traveling during the transition. A stolen resource is represented by a generic sealed sack. A matching production roll briefly brightens the fire. Knight-driven moves trigger a short mounted arrival using the existing cavalry assets. These effects never modify game state. Reduced-motion mode skips travel effects.

Open Art Studio and select **Bandit Hideouts** to inspect the production assets with lighting, wind, rotation, zoom, component and wireframe controls. The studio also previews relocation, blocked production, theft and knight arrival.

## Verification

Run `node --import tsx --test packages/renderer/src/bandits/hideout.test.ts` and `pnpm typecheck`. With the web app running, `HEXLAND_URL=http://127.0.0.1:4187/ node scripts/hideouts-browser-check.mjs` captures studio views and a relocation recording. Set `CHROME_PATH` to use another Chrome installation.

The [studio benchmark](assets/hideouts-validation/studio-benchmark.json) records three-second headless Chrome samples at 1440 × 900. The observed average was approximately 60 FPS and 75 draw calls per frame in the three tested scenes. Run `node scripts/hideouts-benchmark.mjs` against a running production preview to repeat it. This measures the studio scene, with no GPU timing or full-board comparison.

Screenshots and the [relocation recording](assets/hideouts-validation/relocation.webm) are in `docs/assets/hideouts-validation`. A Classic board was also inspected in the browser.

## Remaining work

Terrain accents and layouts are curated variants of the shared composition. The current assets use basic procedural actor, banner and flame motion rather than fully rigged character activities or cloth simulation. Terrain vegetation clearance and close infrastructure avoidance remain approximate. Authored packing choreography, richer component isolation, spatial ambience, mobile benchmarking and full-board performance comparisons remain to be developed. Browser studio inspection does not replace full gameplay validation of theft and knight sequences.
