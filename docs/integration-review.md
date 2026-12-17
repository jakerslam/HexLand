# Environmental and gameplay integration review

## Implemented

- Shared bounded cubic terrain interpolation preserves canonical heights and shared edge positions. Terrain, buildings and roads use the physical sampler. Cross-edge slopes can still differ.
- Cached exterior distance neighborhoods reduce repeated ground initialization work.
- Serializable world clock supports turn, round, frozen and preview advancement. Gameplay defaults to one hour per completed turn, starting at 08:00. Lighting modes are presentation preferences.
- Graphics presets adjust render resolution, water quality and shadow resolution/update rate. Studios load on demand.
- Bounded presentation actors respond to production and construction events. Player trades can show a cart when an actual road path exists.
- Direct trades support consent, counteroffers and atomic exchange. Strong AI can counter. AI uses public production and bank totals for opponent estimates and does not read individual hidden resource types for strategic decisions.
- Match history and end-of-game summaries use recorded events and state. Road inspection distinguishes connected edges from the longest legal route.
- Island Crossing is separately selectable. See [Seafarers](seafarers.md) for rules and deviations.
- The production Environment Lab includes the flagship fixture, frame capture and recording. See [art bible](art-bible.md) and [performance results](performance-baseline.md), including the latest browser benchmark, crop detail comparison and revised flagship capture. See the [technical reuse review](technical-reuse-review.md).

## Validation

The workspace build and typecheck pass. Automated tests cover canonical terrain, clock behavior, trade accounting, maritime routes, graphics bounds and existing Classic mechanics. A browser smoke test opened the Seafarers setup and board. A headless strong-AI Island Crossing match at seed 42851 completed in round 41 with four ships.

The [match stability sample](assets/match-stability-42851.json) completed all 16 strong-AI games across eight seeds in each ruleset. Inventories stayed nonnegative, world time was monotonic, and the next AI turn matched after JSON save/reload. This is a bounded sample, not a guarantee against stalls.

The [rotated AI sample](assets/ai-rotation-42851.json) ran four Classic matches on one seed, rotating the strong player across all seats. Strong won all four. This small sample does not establish general difficulty balance.

## Remaining work and limits

- The flagship is an authored review fixture, not a finished cinematic sequence. The scene still needs closer architectural review, particularly roads through crops and settlement visibility at strategic zoom.
- Terrain surfaces blend grass, soil and rock detail with slope-aware weights, roughness, derivative-based relief and curvature-based ambient shading. Mountain surfaces now include erosion channels and sediment ledges.
- Builders and deliveries use a bounded presentation pool with articulated Blender workers, resource-specific cargo, tool motions, temporary scaffolds, dust and timber stacks. The Environment Lab previews these in the production scene. Resource events can show temporary timber stacks, mine entrances and drying bricks. Villages and cities have bounded decorative residents, and city upgrades stage their architectural reveal. Animated loading crews remain unfinished.
- Mountain relief includes erosion channels and sediment ledges. Building foundations use terrain-following masonry or piers on steep sites. Browser review included a mountain village and the [flagship road and foundation view](assets/environment/flagship-road-foundations.png).
- Environmental ambience has separate controls from music, interface and gameplay effects. The sound beds use original filtered noise and the existing CC0 birds recording.
- Road surfaces can be compared in Art Studio. Classic retains cobblestone. Road decks have smoothed elevations, ground-sampled shoulders and layered retaining courses on steep drops. Larger embankments still need visual authoring.
- Night mode uses warm window panels aligned to authored building surfaces and shared geometry. The Environment Lab can preview the world clock at any hour. [Night review](assets/environment/night-window-review.png) shows the production scene. Shared dock lamps and cool moonlight now accompany the windows and ocean glints. Stars remain unimplemented in the top-down view.
- Optional adaptive resolution now adjusts slowly within bounded limits. Crop and procedural woodland detail levels now use zoom hysteresis. Village and city meshes now use reduced index buffers at strategic zoom. Ship simplification was evaluated and saved less than two percent, so ships retain full detail. Physical mobile GPU performance and longer native-memory profiling remain outstanding. WebGL2 GPU frame timing is available in the lab where supported.
- A 390×844 touch-emulated Chromium smoke test opened Seafarers and rendered the board without page errors or horizontal overflow. The [mobile capture](assets/environment/mobile-seafarers-390.png) records that view. A further touch-emulated test loaded a seeded Classic position, rolled, completed a bank trade and advanced through opposing turns to the next human turn without page errors or horizontal overflow. [Mobile turn capture](assets/environment/mobile-trade-turn-390.png). A complete human mobile playthrough and wider balance testing remain outstanding. Additional published scenarios and gold fields are outside Island Crossing.
- The browser benchmark was a local development run, not a reference hardware certification. The production bundle still reports a large main chunk warning.

## Integrated browser validation

A production-preview spectator match at seed 42851 completed in round 33 with no page errors. The [match trace](assets/environment/browser-full-match.json) and [victory screen](assets/environment/browser-victory.png) record the run. The development-server attempt stalled and was excluded from the result. All-AI games now enter spectator mode on start and resume.

The [visual review matrix](assets/environment/visual-review-matrix.jpg) contains production-renderer captures of terrain scenes, three board sizes and four world-clock hours. Construction, worker and upgrade close-ups and motion recordings are documented separately in the asset directory. These captures are selective visual checks, not exhaustive pixel comparisons.

Reproduce browser checks against a running production preview with `pnpm test:browser mobile-turn`, `pnpm test:browser full-match` or `pnpm test:browser mobile-benchmark`. Set `HEXLAND_URL` to the preview URL, `CHROMIUM_PATH` for an existing Chromium executable if needed, and `HEXLAND_REPORT_DIR` to change the report directory. Install Playwright Chromium with `pnpm exec playwright install chromium`.

A production-preview Seafarers match also completed in round 43 with no page errors. See the [trace](assets/environment/browser-seafarers-match.json) and [victory screen](assets/environment/browser-seafarers-victory.png). The [expanded benchmark](assets/environment/environment-benchmark.json) covers 68 cases. [Repeated-match memory samples](assets/environment/browser-match-stability.json) and [mobile CPU emulation](assets/environment/mobile-cpu-benchmark.json) document the measured limits. Use `pnpm test:browser environment-benchmark` or `pnpm test:browser match-stability` to repeat these checks. Set `HEXLAND_RULESET=seafarers` for the expansion match.

The harbor preview now creates real seeded port locations and coastal settlements, allowing review of docks, cargo, ships and lamps. [Harbor review](assets/environment/harbor-cargo-review.png). Scene teardown explicitly releases shadow targets and render lists.
