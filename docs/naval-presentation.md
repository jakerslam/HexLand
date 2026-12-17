# Naval presentation

The renderer consumes the engine's resolved fortress encounters. It animates
removed ships through submersion, with localized fire, sail wear and temporary
floating debris. Surviving ships on the connected route regroup briefly.
Fortress scorch marks, rubble and wind-driven smoke reflect remaining defenses.
Presentation clocks and effects are independent of authoritative state and
are released after the aftermath. Reduced motion and paused animation skip
these sequences.

The current pirate scenario resolves encounters immediately. It does not
provide an unresolved battle that persists between turns. Presentation does not
add combat rounds or alter outcomes.

## Separate backlog item — fictional naval visual effects

Add a cosmetic event-driven sequence for scripted cannon discharge, brief
muzzle flash and smoke, decorative cannonball meshes on authored paths, and
scripted water and hull impacts. Synchronize these visuals with authoritative
events, keep effects bounded and respect reduced motion. This remains
unimplemented. Any future persistent encounter phases also require an
authoritative unresolved encounter from a supported ruleset.

## Refinement milestone

The renderer now shares a soft smoke texture, shaped flame geometry, bounded
embers and water disturbances. Wreckage uses eight original Blender modules
with shared materials, wave sampling and wind drift. Sinking trim varies with
the encounter sequence. The Naval Combat Studio opens from Art Studio and
supports timeline scrubbing, playback speed, quality, weather, damage previews,
recording and fleet stress scenes. It runs in an isolated scene.

Regenerate the wreckage with Blender 5.3 using
`--python scripts/blender/build-naval-wreckage.py`. The source is
`assets/blender/naval/hexland-wreckage.blend`. The environmental audio is
original synthesized material from `scripts/generate-naval-audio.py`.
Audio provenance is recorded in the audio asset source file.

## Validation

Run the naval scenario, encounter presentation and visual effect tests with
`node --import tsx --test apps/simulator/test/navalScenario.test.ts packages/renderer/src/nautical/encounterPresentation.test.ts packages/renderer/src/nautical/visualEffects.test.ts`.
With the web dev server on port 4179, run
`node scripts/naval-studio-check.mjs` and `node scripts/naval-benchmark.mjs`.
Set HEXLAND_URL and CHROMIUM_PATH to override the server and browser.

Desktop and mobile screenshots, a supported vessel-loss recording and the
benchmark report are in `docs/assets/naval-validation`. The benchmark
measures headless Chrome frame intervals and renderer calls/triangles on an
Apple M3 Pro. It includes Studio water updates and uses 1, 5, 10, 25 and 50
vessels. It has no GPU timer, memory measurement or comparison against an
older build.

## Outstanding work

The authored discharge, moving cannonball and hull impact exchange remains
unimplemented. Ship attachment authoring for those effects, discharge audio,
exchange recordings and sequence presets remain outstanding. Fortress damage
currently uses stage-based rubble and scorch overlays; architectural damage
variants remain future work. Cinematic camera framing and GPU/memory profiling
also remain outstanding. The Studio has no looping exchange preview or
authoritative combat simulation.
