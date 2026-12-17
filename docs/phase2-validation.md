# Consolidation Phase II

## Delivered

- Refined the farmer source, gait and visible accessories, and the robber sack mesh and socket transitions. Ambient camps now use animated guard, scout and looter actors.
- Rebuilt the city wall and all fifteen improvement models and three metropolises in the editable architecture master. Regenerated the improvement artwork. Added a carved flagship and chieftain platform to the barbarian fleet.
- Added tier-specific knight silhouettes, smooth mount transitions and an eviction presentation using the persistent knight instance.
- Added named wheel pivots, distance-driven wheel rotation, a synchronized draft horse, rounded road paths and a bounded merchant travel preview. The transport inspection view supports horse, cargo, speed and playback controls.
- Corrected merchant and Merchant Fleet bank trade rates and open shipping-loop relocation. Added regression tests. See the [CATAN Seafarers FAQ](https://www.catan.com/faq/seafarers) and [Cities & Knights FAQ](https://www.catan.com/faq/cities-knights).
- Split expansion panels into on-demand chunks and batched compatible rigid ambient character surfaces. The game engine remains authoritative.

## Evidence

[Farmer before](visuals/phase2/farmer-before.png) · [after](visuals/phase2/farmer-after.png)  
[Walls before](visuals/phase2/city-walls-before.png) · [after](visuals/phase2/city-walls-after.png)  
[Walls in studio](visuals/phase2/city-walls-studio.png) · [Trade](visuals/phase2/metropolis-trade-studio.png) · [Politics](visuals/phase2/metropolis-politics-studio.png) · [Science](visuals/phase2/metropolis-science-studio.png)  
[Wagon inspection](visuals/phase2/wagon-cargo-studio.png) · [Architecture and transport motion](visuals/phase2/architecture-transport-motion.webm)  
[Desktop](visuals/phase2/desktop.png) · [Mobile emulation](visuals/phase2/mobile.png) · [Browser check](visuals/phase2/browser-check.json)

The paired farmer and wall images are Blender renders with matched camera and lighting. Studio screenshots show production models. The motion recording demonstrates the architecture and wheel preview, and predates the additional horse/cargo controls. A separate gameplay motion recording of knight eviction remains outstanding.

## Measurements

The short headless Chrome low-quality benchmark used the same 1280×800 fixtures and five-second samples before and after ambient batching. The WebGL backend was not independently verified. Results are indicative and do not establish physical-device frame rates.

| Mode | Calls/frame before | Calls/frame after |
| --- | ---: | ---: |
| Classic | 670.3 | 634.1 |
| Seafarers | 1224.8 | 1186.7 |
| Cities & Knights | 697.7 | 699.7 |

[Before](visuals/phase2/performance-before-batching.json) · [After](visuals/phase2/performance-after-batching.json). Cities & Knights did not improve in this sample. The alpha entry chunk remains approximately 1.45 MB uncompressed, with expansion panels split out. Full mode-specific engine loading and developed-board GPU profiling remain open.

## Validation

Type checking, production and alpha builds and 197 automated tests passed. Desktop and emulated mobile alpha checks started Classic and exported feedback without page errors. The alpha build was served locally and packaged locally. No external deployment was authorized or performed.

[Simulation summary and seeds](visuals/phase2/simulation-summary.json) includes 100 Classic games, 100 Cities & Knights games and 102 Seafarers games. Classic and Cities & Knights completed 100 each. At 500 turns, Seafarers completed 31/34 integrated, 24/34 exploration and 29/34 cloth, with zero recorded resource-accounting violations. Extended 2,000-turn runs recovered 12 of 18 timeouts, leaving six unresolved. The Seafarers and Cities & Knights runs were repeated after the shipping and merchant corrections. Seafarers outcomes and final scores were unchanged. The extended runs preceded those corrections. Simulation completion does not establish official rules parity.

Reproduce with `apps/simulator/src/benchmark.ts`, `scripts/cities-knights-simulation.ts` and `scripts/phase2-timeout-check.ts`. The benchmark accepts mode, game count, first seed and turn limit; set `HEX_SEAFARERS_PRESET` for each Seafarers preset.

## Remaining work

| Batch | Status |
| --- | --- |
| A · Characters and robber | Partially implemented. Worker, sack, camp activity and transitions improved. Full authored interactions and gameplay motion review remain open. |
| B · Architecture | Implemented and inspected in Studio. Full gameplay-scale road and terrain review remains open. |
| C · Transportation | Partially implemented. Production vehicles animate along bounded routes and can be inspected with cargo and horses. |
| D · Cavalry and naval | Partially implemented. Knight tiers, mount blending, eviction and flagship geometry improved. Full fleet and encounter animation review remains open. |
| E · Rules and AI | Partially implemented. Two rule corrections have regression coverage; full parity remains open. |
| F · Performance and build | Partially verified. Ambient batching and panel splitting are measured or built locally. |

- Full official scenario-by-scenario parity, rare Cities & Knights interactions and the six long-running Seafarers seeds remain unresolved. Existing parity documents retain the distinctions between adaptations and verified rules.
- Wagon travel is a bounded cosmetic preview for nearby locations. Long or disconnected trips use the camp transition. Full steering, slope suspension, harness deformation and merchant loading animations remain incomplete.
- Character rigs still use rigid pivots. Sack deformation, fully authored hand/ground interactions, complete knight mounting, flagship worker comparisons and recorded gameplay eviction need further visual validation.
- Fleet motion and naval encounters retain existing presentation; a complete authored naval refinement and representative physical-device stress benchmarks remain outstanding.
- Mode-specific engine splitting and production asset pruning remain incomplete. A protected external deployment requires authorized hosting access.
