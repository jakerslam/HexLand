# Cities & Knights asset library

## Scope and current status

The library adds original Blender geometry, glTF exports, fifteen rendered improvement illustrations, a Three.js inspection studio, and read-only presentation for walls, metropolises, merchants, knight tiers and the barbarian fleet. The engine remains authoritative. City improvements remain player-level upgrades and are not placed as independent buildings.

The build drawer and city details share three persistent development cards. Their names follow the [2025 CATAN rulebook](https://www.catan.com/sites/default/files/2025-03/CN3087%20CATAN%E2%80%93Cities%26Knights_%20Rulebook.pdf). Upgrade comparisons show the current and next illustrations, benefits and costs. Other players’ city details are read-only and omit their commodity inventories. Desktop and landscape mobile emulation passed the [build and upgrade checks](../scripts/cities-development-browser-check.ts). See the [desktop build](visuals/cities-knights/build-interface/ck-build-desktop.png), [desktop upgrade](visuals/cities-knights/build-interface/ck-upgrade-desktop.png), [mobile build](visuals/cities-knights/build-interface/ck-build-mobile.png) and [mobile upgrade](visuals/cities-knights/build-interface/ck-upgrade-mobile.png).

This is an incremental art pass. The library includes reusable commercial and academic props and static transport models. Detailed terrain-specific construction and damage stages, animated wagon travel and merchant relocation, fully animated mounting and dismounting transitions, animated sails, additional LOD levels, and comprehensive gameplay-scale visual and physical-device benchmarking remain open. Inactive knights use a dismounted pose. The fleet uses the invasion track for presentation. The three decorative ships do not change invasion strength.

## Source and exports

- [Asset catalog](../assets/metadata/cities-knights-library.json) records runtime paths, source files, materials, animation clips, attachment markers and provenance.
- [Architecture master](../assets/blender/cities-knights/architecture-master.blend) contains named editable collections. Only the trade metropolis is initially visible. Toggle collection visibility in Blender to inspect the others.
- [Rider sources](../assets/blender/cities-knights) derive from the existing HexLand cavalry rig. The horse and riders are batched by material for runtime export. Cavalry uses reduced index buffers at strategic zoom. Static architecture and fleet assets include an authored lower-detail export.
- Character and packhorse sources in the same directory derive from the original HexLand worker and horse.
- Runtime GLBs live in `apps/web/public/assets/cities-knights/models`. Illustrations live in the adjacent `thumbnails` directory.

Run Blender 5.3 in background from the repository root, in this order.

1. `Blender -b -noaudio -P scripts/blender/build-cities-architecture.py`
2. `Blender -b -noaudio -P scripts/blender/build-cities-knight-tiers.py`
3. `Blender -b -noaudio -P scripts/blender/optimize-cities-cavalry.py`
4. `Blender -b -noaudio -P scripts/blender/build-cities-characters.py`
5. `Blender -b -noaudio -t 6 -P scripts/blender/render-cities-thumbnails.py`
6. `node scripts/generate-cities-lods.mjs`
7. `python3 scripts/describe-cities-assets.py`

Blender is Z-up, with glTF exports in Y-up coordinates. Wall sections use base-centered origins and named start/end markers. Ships include bow, stern, waterline and center markers. Carts include harness and axle markers. The catalog stores marker translations in glTF coordinates. The rider and horse retain their original shared rig coordinates.

## Scale and presentation

The strategic board compresses architectural scale. Wall and city models share the city's deterministic orientation and terrain placement. Wall footing extensions sample the existing terrain surface. Metropolis landmarks sit near the rear of the existing city at ground level. Category accents are separate from ownership cloth. Gameplay state is never modified by the renderer.

The studio is available through Art Studio → Cities & Knights Studio → Architecture library. Select a model, toggle the city context and animation, change ownership color or night lighting, and orbit or zoom. Copies provide a local stress preview. The displayed counters describe the studio scene, not a complete game board.

## Art direction and provenance

The guiding references are [Age of Empires IV](https://www.ageofempires.com/games/age-of-empires-iv/) for recognizable architectural silhouettes, [Anno 1800](https://www.ubisoft.com/en-us/game/anno/1800) for commercial districts, and [Tiny Glade](https://store.steampowered.com/app/2198150/Tiny_Glade/) for connected architectural details. HexLand geometry, textures and illustrations are original project assets. No reference-game models or textures were copied.

Potential external sources were reviewed. [Poly Haven](https://polyhaven.com/license) offers CC0 assets. [Quaternius](https://quaternius.com/license.html) publishes terms allowing incorporation in games while restricting redistribution as standalone assets. No new third-party models were imported for this pass. Check individual terms before adding external files.

The improvement labels follow the 2025 [CATAN Cities & Knights rulebook](https://www.catan.com/sites/default/files/2025-03/CN3087%20CATAN%E2%80%93Cities%26Knights_%20Rulebook.pdf). The architectural illustrations do not change improvement costs or effects.

## Validation

`node --import tsx --test packages/renderer/test/citiesArchitecture.test.ts` checks catalog completeness, binary GLB headers, model availability, ownership materials, rider animations and all fifteen thumbnails. Run the existing workspace test suite and typecheck for gameplay regressions.

With the web app running, `node scripts/verify-cities-art.mjs` captures browser studio and scenario evidence. Set `HEX_URL` and `CHROME_PATH` when using a different server or Chrome installation. `node scripts/benchmark-cities-art.mjs` samples studio FPS and render counters with software WebGL. These results depend on the host and do not represent physical mobile hardware. The studio benchmark uses headless Chrome with SwiftShader at 1280 × 800 on an Apple M3 Pro with 18 GB RAM. It measures frame intervals and CPU submission, with no GPU timing. See [the recorded measurements](visuals/cities-knights/browser-benchmark.json). At 50 copies the detailed rider scene ran at approximately 1 FPS and the flagship scene at 13 FPS. These are unoptimized studio stress cases, and require further profiling before use at that density. Browser validation captured five screenshots with no page errors. The full automated suite passed 174 tests, along with typechecking and the production build.

## Visual evidence

[Improvement contact sheet](visuals/cities-knights/improvement-contact-sheet.png) · [High-resolution inspection renders](visuals/cities-knights/inspection) · [Fleet and knight studio motion](visuals/cities-knights/recordings/fleet-and-knight-studio.webm) · [Runtime board](visuals/cities-knights/walled-city-runtime.png)

The motion recording captures studio playback. Dedicated recordings for wall construction, merchant travel and other gameplay transitions remain outstanding. The studio exposes model selection, city context, ownership, lighting, animation and copy count. More detailed terrain, damage and construction inspection controls remain future work.

Regenerate the contact sheet with `python3 scripts/compose-cities-sheet.py` after rendering thumbnails. With Playwright FFmpeg installed, `node scripts/record-cities-art.mjs` records a fresh studio session.

![Trade metropolis](visuals/cities-knights/trade-metropolis-studio.png)
![Walled city](visuals/cities-knights/walled-city-studio.png)
![Science metropolis](visuals/cities-knights/science-metropolis-studio.png)
![Longship](visuals/cities-knights/longship-studio.png)
