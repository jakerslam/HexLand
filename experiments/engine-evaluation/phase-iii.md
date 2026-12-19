# Godot Phase III wrap-up

Further graphical development is paused in favor of the [engine decision](engine-decision.md). Production Three.js and the authoritative simulation remain unchanged.

## Working experiment

The native Godot project now consumes production geology meshes, vertex pigments, coastal beaches, vegetation and terrain-conforming roads. It adds Forward+ SDFGI, ambient occlusion, indirect lighting, reflections and glow, weather presets, spatial audio and particles. P switches to a CharacterBody3D walking view with a navigation mesh. The bridge remains authoritative for construction. This is a presentation fixture, not a complete game.

From the repository root, run `experiments/engine-evaluation/run-godot.sh`. Set `GODOT_BIN` to the editor executable if it differs from the default. Right drag orbits, middle drag pans, the wheel zooms, 1–3 switch camera views, P enters walking, M toggles audio, G toggles markers, H toggles UI and C captures a screenshot. Use the toolbar to select weather and lighting features. The bridge binds to localhost on port 47932. Restart it after source edits. For web, export using Godot's Web preset into `web-build` and run `experiments/engine-evaluation/run-godot.sh --web`. Web export uses Compatibility rendering.

![Strategic view](results/phase3-strategic.png)
![Settlement view](results/phase3-settlement.png)
![Character view](results/phase3-character.png)
![Rain](results/phase3-rain.png)
![Night](results/phase3-night.png)

[Native camera motion](results/phase3-motion.webm) and [golden hour](results/phase3-golden.png) show the same prototype. These captures are not matched-camera proof of superiority over the production renderer. The native movie was rendered by Godot Movie Maker and transcoded to WebM.

## Extension findings

Run `experiments/engine-evaluation/extension-lab/setup.sh` to fetch pinned, checksum-verified Terrain3D 1.1.0 and Sky3D 2.1.0 releases and generate the sampled height raster. Open the extension-lab project with Godot 4.8. Set `HEXLAND_EXTENSION_CAPTURE` to an absolute PNG path and `HEXLAND_EXTENSION_EXIT=1` for automated capture.

Terrain3D imported the procedural height raster and returned the expected center height (0.0523025). It offers clipmaps, collision, sculpting and terrain queries under MIT. The heightfield loses the original sharp geological mesh and precise coast boundaries, so the showcase retains native meshes. Sky3D ran in the isolated native project under MIT with separate bundled asset terms. It supplies atmospheric controls. The showcase retains its simpler procedural sky and shared weather controls. [Extension capture](results/phase3-extensions.png). Godot web requires a custom extension-enabled template for GDExtension use. Neither extension was validated in a browser.

GodotOceanWaves at commit `a171446f8174348895aaafc426576c26261058b9` (MIT) was run from upstream on Metal. The compute pipeline produced repeated push-constant errors. A scratch alignment change exposed further texture access errors. It was not integrated. Its RenderingDevice compute approach is unavailable in Compatibility. The existing native water shader remains in use. A reliable FFT implementation on this platform is open work.

## Measurements and limits

[Native lighting samples](results/phase3-lighting.json) use the M3 Pro, Forward+, 1280 × 800, two repeats of roughly two seconds per feature after a one-second warmup. Feature indices 0–5 mean full lighting, no GI, no AO, no indirect, no SSR, no glow. GPU values are Godot viewport render timings. These short samples are sensitive to caching and synchronization.

[Native capped run](results/phase3-benchmark.json) reports approximately 16.7 ms median, 17.1 ms p95 and 576 draw calls. The native run logged one RID and one ObjectDB leak on exit. [Browser hardware results](results/hardware-browser.json) report Chrome Metal for the Godot web run, with 34.5 s startup, 87.2 MB transferred and 33.3 ms median. The older Three.js rows use different scene detail and startup criteria, so they cannot establish a controlled speed ratio. The web screenshot is [here](results/godot-web-hardware.png). Web lacks the native lighting features and the large JSON transfer is a significant startup cost. Browser and native GPU measurements are not interchangeable.

The project still needs matched-camera comparisons, production-quality import and material validation, web startup reduction and lifecycle cleanup. Native navigation and editor automation were exercised in limited fixtures. No full migration or cross-engine performance winner is established.
