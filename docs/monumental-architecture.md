# Monumental architecture library

## Assets

The five original Blender masters live in `assets/blender/monuments/`. Each contains four editable construction collections and a distant collection. Only the completed collection is visible when the file opens. The matching GLBs live in `apps/web/public/assets/monuments/`. The runtime manifest in `assets/metadata/monument-runtime-manifest.json` records authored Y-up bounds, file sizes, triangle counts, materials and animation pivots.

| Wonder | Design | Animated elements |
| --- | --- | --- |
| Beacon of Tides | Tapered masonry tower, gallery, lantern, keeper’s cottage and quay | Lantern rotor, beam and flag |
| Highland Citadel | Curtain walls, gate, keep and crenellated towers | Banner |
| Celestial Observatory | Colonnaded drum, ribbed copper dome, telescope and scholarly buildings | Telescope and banner |
| Grand Shipyard | Slipway, timber hull frames, workshops and crane | Crane and banner |
| Royal Aqueduct | Voussoir arches, piers, channel and reservoir | Water glints and banner |

Stages progress from foundations and scaffolds through structural construction to the completed landmark. The distant model is a simplified completed asset. Player color is applied to heraldry. Lamp, window and beam materials respond to night lighting. Geometry is shared across instances, while ownership and lighting materials are cloned and released per instance.

The renderer places landmarks beside the existing settlement, samples the terrain height and favors the water-facing direction where a lake is adjacent. Geometry remains upright. These are flat architectural foundations, so steep slopes can still show gaps or overlap. No gameplay rules, costs, victory conditions or AI decisions were changed.

## Production

Run Blender 5.3 with the following scripts from the repository root.

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b -t 2 -P scripts/blender/build-monumental-beacon.py
/Applications/Blender.app/Contents/MacOS/Blender -b -t 2 -P scripts/blender/build-monumental-library.py
node scripts/monument-manifest.mjs
```

The shared authoring module `scripts/blender/monumental_common.py` supplies beveled masonry, roof courses, arches, joinery and original seamless grain textures. Static meshes are merged by material in the runtime exports. Animated parts remain separate with named pivots. The scripts overwrite the generated masters and exports. Blender’s packed textures remain editable within the masters.

## Component catalog

| Component | Authoring entry point | Use |
| --- | --- | --- |
| Dressed arches | `arch` in the library script | Citadel gate and aqueduct piers |
| Battlements | `battlements` | Citadel keep |
| Masonry courses | `masonry_box`, `sector` | Walls and lighthouse shaft |
| Roof assemblies | `roof` | Cottages and workshops |
| Timber cottages | `cottage` | Keeper and maintenance buildings |
| Scaffolds | `scaffold` | Construction stages |
| Heraldic banners | `pennant`, `flag` | Ownership and wind motion |
| Dome and instruments | `dome` and observatory pivots | Observatory |
| Hull frames and crane | `shipyard` | Shipyard |
| Channel and reservoir | `aqueduct` | Water infrastructure |

The Blender scripts expose reusable construction functions. Runtime exports merge static meshes by material and retain animated pivots. Standalone component GLBs can be exported from the editable masters when a future feature needs them.

## Reference and provenance

All geometry and texture pixels were generated for HexLand. No commercial game models or external texture files were incorporated. The runtime assets are project artwork. The following historical references informed the designs.

- Beacon — [Ocracoke Light Station historic structure report](https://irma.nps.gov/DataStore/FileSource/Get/2229731?filename=CAHA+Ocracoke+Light+Station+HSR+Final.pdf) and [US Lighthouse Society glossary](https://uslhs.org/resources/education/glossaries-facts-trivia/lighthouse-glossary-terms) for tower, gallery and lantern vocabulary.
- Citadel — [English Heritage castle history](https://www.english-heritage.org.uk/castles/castles-through-time/) for walls, towers and keep composition.
- Observatory — [Royal Museums Greenwich](https://www.rmg.co.uk/royal-observatory) for the domed telescope building.
- Shipyard — [Portsmouth Historic Dockyard](https://demo.historicdockyard.co.uk/discover/boathouse-4/) for timber shipbuilding context.
- Aqueduct — [UNESCO Pont du Gard](https://whc.unesco.org/en/list/344/) for masonry arches and elevated channels.

The game references inform the art direction.

- [Civilization VI wonders](https://www.civilopedia.net/en-US/gathering-storm/wonders/intro/) suggest recognizable silhouettes and a sense of completion.
- [Anno 1800 art direction](https://news.ubisoft.com/en-us/article/69SwK8nqv5rDUdEzqbNt6h/create-the-unknown-how-anno-1800-put-a-creative-spin-on-the-industrial-revolution) informs the emphasis on material families and industrial context.
- [Age of Empires IV landmarks](https://www.ageofempires.com/games/age-of-empires-iv/civilizations/zhu-xis-legacy/) provide a reference for distinct architectural identities.
- [Clash of Clans building progression](https://support.supercell.com/clash-of-clans/en/articles/building-in-the-capital-3.html) informs the emphasis on legible upgrades.
- [Tiny Glade](https://store.steampowered.com/app/2198150/Tiny_Glade/) provides a reference for whimsical masonry and cottages.
- The requested Settlers, Foundation, Endless Legend, Warcraft and Sea of Thieves references informed the visual brief’s emphasis on readable proportions, fantasy color and maritime details.

No proprietary meshes, textures or illustrations were copied.

## Inspection and validation

Open Art Studio → Wonders. Gallery provides close-up rotation, stage selection, previous-model comparison, ownership, time of day, wind, wireframe and manual LOD. Harbor, highland, valley and civilization use the production world renderer with read-only preview fixtures. The world scenes use generated terrain and favor matching sites rather than constructing bespoke terrain.

Run the asset tests with `node --import tsx --test packages/renderer/src/architecture/monumentAssets.test.ts`. The browser check at `scripts/monuments-browser-check.mjs` expects the dev server at `http://127.0.0.1:4177`. Set `HEX_URL` and `CHROME_PATH` to override it. Screenshots are under `docs/assets/monuments-validation/`.

## Limitations

The environmental animations are lightweight presentation effects. Gates and inhabitants do not animate yet. The distant assets are static simplifications rather than a separate low-detail model for each unfinished stage. Night windows and the beacon beam are material effects without additional dynamic lights. Terrain fitting uses one sampled foundation height rather than individually fitted retaining walls. The Studio’s previous-model comparison uses the prior Seafarers GLBs. Performance depends on the browser and GPU, and the available browser measurements do not establish mobile GPU performance.

## Measured asset costs

Completed detail and distant GLBs from the runtime manifest

| Wonder | Detail triangles | Distant triangles | Detail KiB | Distant KiB |
| --- | ---: | ---: | ---: | ---: |
| Beacon | 9,282 | 4,060 | 702.7 | 318.1 |
| Citadel | 6,614 | 2,886 | 550.7 | 241.5 |
| Observatory | 4,254 | 3,556 | 306.0 | 254.7 |
| Shipyard | 4,838 | 2,814 | 383.5 | 233.1 |
| Aqueduct | 4,464 | 1,866 | 369.2 | 173.1 |

The browser timing report in `docs/assets/monuments-validation/browser-timings.json` measures three-second animation-frame intervals in headless Chrome at 1440 × 900. These are browser frame-pacing measurements. GPU time, device thermals and mobile performance remain unmeasured.

Motion recordings cover each completed wonder and a construction transition. `scripts/monuments-motion-check.mjs` captures them through the live WebGL canvas. `scripts/monuments-verify-recordings.mjs` decodes the recordings and checks for changing frames. `scripts/monuments-world-check.mjs` captures the production landscape and a closer camera view.
