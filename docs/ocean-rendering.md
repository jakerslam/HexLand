# Ocean rendering and vessel interaction

## Architecture

The renderer owns presentation only. Classic rules and authoritative state are unchanged.

- `water/oceanSurface.ts` creates one continuous, world-space displaced mesh, a seabed and a shared reflection target. A nonuniform grid concentrates vertices near the board. The mesh, material, distance texture and target survive ordinary game-state updates. They are disposed with the scene.
- `nautical/oceanWaves.ts` defines the wave components. The same table generates GLSL and evaluates CPU height, derivatives, normal and vertical velocity. Time is shared and stops when animation is paused. The height field includes a bounded second harmonic. It has no horizontal Gerstner displacement.
- `nautical/buoyancy.ts` samples the center and four hull points, including coastal attenuation, and smooths heave, pitch and roll. Navigation stays in the existing planar controller. Blender markers provide the visual hull dimensions and waterline.
- `water/wakeRenderer.ts` draws pooled, bounded, world-space history ribbons for stern turbulence and diverging wakes. Samples expire while stopped. A local bow effect scales with speed. A bounded subset of vessel and wake samples also perturbs surface normals and reflection distortion.
- `createCoastField` rasterizes the existing rounded coastline sections into a world-space distance texture. It drives shallow color, wave attenuation and broken shoreline foam. Navigation continues to use the original rounded land and beach polygons.
- The planar reflection uses a single mirrored orthographic camera and a shared, throttled render target. The ocean, seabed and wake layer are excluded from that pass. A sky-color approximation remains available at low quality.
- Settings persist in the game settings. Art Studio → Ocean Lab uses the production `WorldView`, with scene, wave, lighting, reflection, water, wake, quality and debug controls, JSON presets, frame capture, recording and a benchmark matrix.

## Reference board and provenance

| Reference | Principle and use |
| --- | --- |
| [Sea of Thieves technical art, SIGGRAPH 2018](https://history.siggraph.org/wp-content/uploads/2022/09/2018-Talks-Ang_The-Technical-Art-of-Sea-of-Thieves.pdf) | Layer wave peaks, view angle and sunlight to distinguish water colors. HexLand uses a small analytic field rather than an FFT simulation. |
| [Anno 1800](https://www.ubisoft.com/en-gb/game/anno/1800/news-updates) | Keep ships and coast readable at strategy scale. Separate maritime traffic from land composition. |
| [The Settlers: New Allies](https://www.ubisoft.com/en-us/games/the-settlers-new-allies) | Use clear coastal color and restrained turquoise against the miniature terrain. |
| [The Wind Waker](https://repository.tudelft.nl/file/File_da70f977-033b-4fa0-ab61-cd93d699b52b#page=68) | Favor readable, stylized crests and sailing silhouettes. |
| Tiny Glade, Cities: Skylines II, Foundation, Northgard, Valheim, Black Flag, Breath of the Wild | Artistic references for miniature integration, readable coastlines and restrained environmental motion. No assets or code are taken from these games. |
| [GPU Gems water chapter](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models) | Geometric waves plus finer normal detail. The equations are implemented independently. |
| [Three.js Reflector](https://threejs.org/docs/pages/Reflector.html), [Water source](https://github.com/mrdoob/three.js/blob/dev/examples/jsm/objects/Water.js) | Evaluated shared planar rendering and normal distortion. The existing orthographic camera needs an orthographic reflection camera. No addon source was copied. Three.js is [MIT](https://github.com/mrdoob/three.js/blob/dev/LICENSE). |
| Three.js Refractor / Water2 | Screen-space refraction needs another scene pass. The current implementation uses a cheaper procedural seabed distortion and depth-color approximation. |
| [Quaternius Ships Pack](https://quaternius.com/packs/ships.html) | CC0 1.0. The original GLB remains the source. The Blender adaptation adds named hull, waterline, pivot and wake markers. See `apps/web/public/assets/ships/ASSET-CREDIT.txt`. No external water textures are required. |

The editable source is `assets/blender/hexland-sail-ship.blend`. Rebuild it and the runtime GLB with `Blender -b -P scripts/blender/prepare-sail-ship.py` from the repository root.

## Quality and controls

Low uses reduced geometry, sky reflection and no planar pass. Medium uses a 256-pixel reflection target. High uses 512 pixels and Ultra 768 pixels by default. Ocean Lab can override the resolution and update rate. Reflection target memory is estimated as color plus depth at eight bytes per pixel. All presets retain the same CPU wave field.

The studio's route controls exercise circuit, curved and long crossing routes through the existing navigation controller. Its benchmark runs 20 cases, four seconds each, at seed 42851. It records actual spawned vessel counts, frame percentiles, CPU timings, draw calls, triangles, geometry and texture counts, initialization and wake samples. Development-only loopback endpoints save explicit captures and benchmark results to `docs/assets/ocean`.

## Validation

- `pnpm typecheck`
- `pnpm exec tsx --test packages/renderer/test/*.test.ts apps/simulator/test/*.test.ts`
- `pnpm build`
- [Before Classic](assets/ocean/before-classic.jpg), [After Classic](assets/ocean/after-classic.jpg), [coastal scene](assets/ocean/flagship-coast.jpg), [grazing reflection](assets/ocean/reflection-grazing.jpg)
- The WebM captures in [ocean assets](assets/ocean/) show the production canvas. The browser was also inspected at normal and grazing angles. The recorded video was decoded successfully with OpenCV.

## Known limits

- Reflections use a flat plane and filtered normal distortion. They lack off-screen geometry, physically accurate roughness convolution and reflected cloud volumes. Reflection timing is CPU submission time, not GPU time.
- The seabed is a procedural depth approximation. There are no separately modeled underwater rocks or vegetation, full scene refraction, or bathymetric gameplay data.
- The wave field is a height field. Shore slowing and breaking are visual approximations. There is no fluid simulation or true hull displacement of mesh vertices.
- Hull contact and wake normal disturbances are limited to eight vessels and sixteen historical samples. Other vessels still receive buoyancy and world-space wakes. Wake clipping is sampled and can miss a narrow shoreline crossing between vertices.
- Wind direction is shared by waves, sails, foliage, crops and smoke. Clouds retain their separate menu/loading animation.
- GPU timer queries, mobile hardware measurements and long-duration memory profiling remain outstanding. Browser timings vary with display, GPU and developer tools. The short benchmark includes warm-up and initialization spikes.
- Further maritime work should prioritize spatially indexed wake disturbances, GPU timing, multi-island stress scenes and underwater geometry before adding gameplay mechanics.

## Measured browser run

The [raw results](assets/ocean/benchmark-1797445319543.json) use seed 42851, High quality and four seconds per case. These are local browser observations, not a hardware-independent performance guarantee. The browser capped at approximately 120 FPS.

| Scene | 2 vessels FPS | 10 vessels FPS | 25 vessels FPS | 50 vessels FPS | 50-vessel p95 / p99 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Classic 19 | 120 | 119 | 108 | 71 | 22.6 / 150.8 ms |
| Classic 37 | 120 | 120 | 108 | 70 | 38.8 / 202.4 ms |
| Classic 61 | 107 | 97 | 95 | 64 | 44.1 / 145.8 ms |
| Open ocean | 120 | 120 | 117 | 72 | 73.1 / 79.8 ms |

The 50-vessel cases have substantial frame-time spikes. The benchmark measures CPU submission and frame cadence, and does not isolate GPU cost. The [motion capture](assets/ocean/ocean-motion-1797445155696.webm) contains approximately ten seconds of production rendering. Capture and benchmark results were inspected locally. Full mobile, long-run, and GPU profiling remain open.
