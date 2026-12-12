# KayKit Medieval Hexagon Pack — source record

- **Creator:** Kay Lousberg / KayKit
- **Source repository:** https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0
- **Publisher listing:** https://kaylousberg.itch.io/kaykit-medieval-hexagon
- **License:** CC0 1.0 Universal. The creator allows personal and commercial use without required attribution, and asks users not to resell unmodified copies or claim the original assets as their own.
- **Selected model:** `buildings/red/building_home_A_red.gltf`
- **Included dependencies:** its `.bin` buffer and `hexagons_medieval.png` atlas.
- **Local modifications:** the original files are preserved unchanged. Adapted material assignments, variants, and the composed production asset are in `assets/blender/hexland-village-poc.blend`; the optimized runtime export is `apps/web/public/assets/buildings/hexland-village.glb`.

The source CC0 notice is retained in [`LICENSE.txt`](LICENSE.txt) and [`LICENSE-repository.txt`](LICENSE-repository.txt). The second file is a provenance copy of the repository's root license file.

## City and windmill templates

These unchanged blue variants from the same CC0 pack are also included for the HexLand city and standalone decorative asset exports:

| Source | HexLand use |
| --- | --- |
| `gltf/buildings/blue/building_church_blue.gltf` | Adapted civic town hall; cross removed and front clock retained |
| `gltf/buildings/blue/building_market_blue.gltf` | Marketplace |
| `gltf/buildings/blue/building_tavern_blue.gltf` | Brewery reference asset |
| `gltf/buildings/blue/building_blacksmith_blue.gltf` | Furnace/workshop reference asset |
| `gltf/buildings/blue/building_windmill_blue.gltf` | City landmark and animated windmill |

The `.bin` buffers and shared `hexagons_medieval.png` atlas accompany the models. The original cottage source above remains the starting point for the village and three city residences. All downloaded source files remain unmodified; the editable city scene is [`assets/blender/hexland-city-windmill.blend`](../../blender/hexland-city-windmill.blend), and runtime exports and the composition manifest are documented in [`docs/city-windmill-asset-pipeline.md`](../../../../docs/city-windmill-asset-pipeline.md).
