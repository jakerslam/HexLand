# Forest art and material refinement

## Reference board

The following are visual design observations. The linked games retain their own artwork and rights.

| Reference | Principle for HexLand |
| --- | --- |
| [The Settlers: New Allies](https://news.ubisoft.com/en-us/article/6NtE2uJMM9YcZUxXW5mfVE/the-settlers-new-allies-blessings-of-the-elders-adds-new-game-mode-changes-up-production) | Keep woodland readable beside working settlements and roads. |
| [Tiny Glade](https://store.steampowered.com/app/2198150/Funkin/) | Soft contact and miniature-scale variation. |
| [Clash of Clans](https://supercell.com/en/games/clashofclans/) | Clear silhouettes and broad color groupings at board zoom. |
| [World of Warcraft](https://www.worldofwarcraft.blizzard.com/) | Painted foliage gradients and distinct warm highlights. |
| [Palia foliage study by Luiza Tanaka](https://luizatanaka.artstation.com/projects/VJ4Agb) | Species-specific foliage and efficient reusable vegetation. |
| [Northgard](https://northgard.net/) | Separate terrain and building silhouettes. |
| [Foundation](https://www.polymorph.games/foundation/) | Organic settlement edges. |
| [Anno 1800](https://www.ubisoft.com/en-us/game/anno/1800) | Dense landscape detail with clear land-use boundaries. |
| [Breath of the Wild](https://www.zelda.com/breath-of-the-wild/) | Broad painted color shapes and gentle natural variation. |
| [Timberborn](https://timberborn.com/) | Readable tree forms and resource identity. |
| [Dorfromantik](https://www.toukana.com/dorfromantik) | Miniature board cohesion and soft terrain transitions. |

## Asset research and provenance

| Source | Creator / license | Decision |
| --- | --- | --- |
| [Poly Haven forest ground](https://polyhaven.com/a/forrest_ground_01) | Poly Haven, CC0 | Natural litter and moss reference. Photographic detail would need simplification. |
| [ambientCG Bark001](https://ambientcg.com/view?id=Bark001) | ambientCG, CC0 | Bark grain reference. No texture imported. |
| [KayKit Forest](https://kaylousberg.itch.io/kaykit-forest) | Kay Lousberg, CC0 | Existing optional comparison assets remain available. |
| [Quaternius Nature MegaKit](https://quaternius.com/packs/stylizednaturemegakit) | Quaternius, CC0 | Strong alternative for future art studies, with a different silhouette language. |
| [Kenney Nature Kit](https://kenney.nl/assets/nature-kit) | Kenney, CC0 | Simple shapes suitable for blockouts. |
| [OpenGameArt Nature Kit](https://opengameart.org/content/nature-kit) | Kenney, CC0 | Same family of reusable nature pieces. Check individual licenses for other uploads. |

The new models and texture maps are original code-generated HexLand assets. No external textures or models were incorporated in this pass. The CC0 sources above do not require attribution. Existing asset credits remain applicable.

## Production changes

- Oak crowns use overlapping scalloped foliage shelves, folded leaf sprays, connected branches and roots. Birch keeps its pale marked bark and more open crown. Pines have irregular boughs with smaller needle fans.
- Shared mipmapped pigment maps provide bark grain and foliage marks. Bark follows tube UVs along each branch. The shared tree shader adds height shading, restrained relief and roughness variation.
- The forest floor uses a periodic pigment texture with moss, earth and litter colors. World-space canopy proximity darkens the ground beneath nearby trees.
- Logs have tapered irregular bark, colored end grain, growth rings, moss and broken branch remnants. Woodland rocks have irregular profiles and moss-colored upper surfaces.
- Forest Gallery supports previous/refined tree geometry, untextured and wireframe views, camera and lighting controls, and isolated floor, log and rock studies. Art Studio exposes texture strength, canopy shading, relief, roughness and contact controls through its existing JSON presets.
- Placement and game rules are unchanged. Previous geometry comparison preserves tree positions and the current floor, lighting and infrastructure.

## Visual verification

Seed 42851, same gallery camera and display size for paired captures. The previous-geometry view uses the new ground material, so it isolates tree changes. The [original baseline](assets/forest-refinement/baseline-single.jpg) predates the changes.

![Refined board](assets/forest-refinement/refined-board19.jpg)

[Floor](assets/forest-refinement/study-floor.jpg) · [Log](assets/forest-refinement/study-log.jpg) · [Rock](assets/forest-refinement/study-rock.jpg) · [Oak close-up](assets/forest-refinement/study-oak-close.jpg) · [Oak](assets/forest-refinement/refined-oak-mature.jpg) · [Oak ages](assets/forest-refinement/refined-oak-ages.jpg) · [Pine ages](assets/forest-refinement/refined-pine-ages.jpg) · [Birch ages](assets/forest-refinement/refined-birch-ages.jpg) · [Coast](assets/forest-refinement/refined-coast.jpg) · [Farmland](assets/forest-refinement/refined-farmland.jpg) · [Settlement](assets/forest-refinement/refined-settlement.jpg) · [Classic](assets/forest-refinement/refined-classic.jpg)

Each refined scene has a matching `previous-*.jpg` in the same directory. The screenshots include the gallery controls.

## Browser measurements

| Board | Trees | Previous triangles | Refined triangles | Draw calls | Refined p95 / p99 |
| --- | ---: | ---: | ---: | ---: | --- |
| 19 hex | 201 | 270,954 | 438,342 | 113 | 10.0 / 10.4 ms |
| 37 hex | 397 | 498,299 | 819,379 | 191 | 10.1 / 10.8 ms |
| 61 hex | 700 | 768,236 | 1,366,028 | 293 | 10.8 / 12.2 ms |

The browser reported 119–120 FPS. Refined CPU render p95 was approximately 0.7–1.9 ms. Initialization samples ranged from 5 ms on a warm 19-hex scene to 284 ms on the 61-hex scene. Texture counts were 11, 16 and 18 before additional assets were loaded. These are browser observations, not GPU timing or memory measurements. The 19-hex triangle count increased about 62% and the 61-hex count about 78%. Draw calls stayed constant. Test on lower-end GPUs before raising density.

## Limitations and next passes

- Canopies remain procedural and can look like layered pads in close-up. A hand-authored hero tree and baked foliage atlas are the next useful quality step.
- Relief is a restrained shader approximation. Dedicated tangent-space normal and roughness maps would give artists more precise control.
- The gallery compares old tree geometry with new ground. It does not provide a complete old-material scene switch.
- Floor detail uses a shared periodic texture and proximity shading. Highly zoomed ground can repeat.
- Global lighting is retained for consistency with other terrain. Evaluate architecture and road materials next, followed by terrain-specific contact and material calibration.
- GPU memory, continuous camera-motion profiling and mobile benchmarks remain to be measured.
