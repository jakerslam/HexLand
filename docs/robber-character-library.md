# Robber and bandit character library

## Implementation

The robber is a separate, selectable presentation actor. The biome hideout stays at the authoritative tile and packs and reveals during relocation. Dragging previews the character, and cancellation restores its site. Engine commands still decide the destination and theft. The actor never stores or exposes stolen resources.

The original Blender transform rigs provide idle, walk, run, lift, place, rummage and surprise clips. The independent sack has empty, partial and full variants and shoulder and hand sockets. The leader, scout, guard and looter share joint naming and animation conventions. Rigid geometry is batched by joint and material for export. The Three.js actor shares cached GLB geometry and owns its animation mixer.

## Sources and regeneration

- Editable sources: [Blender files](../assets/blender/robbers)
- Runtime exports: [GLBs](../apps/web/public/assets/robbers)
- Source generator: `Blender -b -noaudio -P scripts/blender/build-robber.py`
- Original synthesized footstep and fabric audio: `python3 scripts/generate-bandit-audio.py`
- Runtime catalog and socket names: [actor.ts](../packages/renderer/src/bandits/actor.ts)

The meshes, animation and audio are original project assets. No external character models or samples were imported. The rig uses articulated object pivots rather than deforming skin. Blender 5.3 saves compressed source files.

## Inspection and validation

Open Art Studio → Bandit Hideouts → Character library. The inspector supports role, sack, attachment, clip, playback speed, scrubbing, rotation, night lighting, sequence previews and stress-copy count.

[Front](visuals/robbers/robber-front.png) · [Side](visuals/robbers/robber-side.png) · [Rear](visuals/robbers/robber-rear.png) · [Night guard](visuals/robbers/guard-night.png) · [Motion recording](visuals/robbers/recordings/bandit-motion.webm) · [Classic drag recording](visuals/robbers/recordings/classic-drag-relocation.webm)

The [studio benchmark](visuals/robbers/studio-benchmark.json) uses headless Chrome with SwiftShader at 1280 × 800. It reports rolling frame intervals, render submission, draw calls, triangles and geometry counts. Shadows are disabled above four copies. It does not measure GPU time or physical mobile hardware. Large crowds remain draw-call heavy.

Desktop browser fixtures confirmed relocation in Classic, Seafarers and Cities & Knights, including a Classic drag. [Validation results](visuals/robbers/gameplay-validation.json) and [drag result](visuals/robbers/gameplay-validation-classic.json). The fixtures set the move step directly.

Run `node --import tsx --test packages/renderer/src/bandits/*.test.ts` for asset, socket and deterministic site checks. With the web app running, the scripts in `scripts/verify-robber-art.mjs`, `scripts/record-robber-art.mjs`, `scripts/benchmark-robber-art.mjs` and `scripts/verify-robber-gameplay.mjs` exercise browser inspection and seeded board fixtures. Set `HEX_URL` and `CHROME_PATH` to override the defaults.

## Remaining work

The current integration uses short procedural travel and authored rigid-joint clips. Fully authored sack handoffs, detailed tent folding, slope-aware foot planting, independent ambient bandit patrols, and a full knight-eviction cinematic remain future work. The studio does not yet provide side-by-side playback or a complete set of modular clothing exports. Dedicated low-detail meshes, GPU profiling, physical touch-device testing, and recordings of every gameplay sequence remain outstanding.
