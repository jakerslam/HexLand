# Broken Sky workflow review

Reviewed [The Broken Sky](https://github.com/witnesstodark/broken-sky) at
`6d76844bbeaf478773c5150b855a810da20c7813`. Its [AGENTS.md](https://github.com/witnesstodark/broken-sky/blob/6d76844bbeaf478773c5150b855a810da20c7813/AGENTS.md), [contribution guide](https://github.com/witnesstodark/broken-sky/blob/6d76844bbeaf478773c5150b855a810da20c7813/CONTRIBUTING.md) and [scenario runner](https://github.com/witnesstodark/broken-sky/blob/6d76844bbeaf478773c5150b855a810da20c7813/game/Tools/run_game.ps1) describe a focused loop.

## Useful practices

- Give each task a reproducible starting location and expected result. Keep scripts that drive the actual game, capture named images, report completion and errors, and retain a short movement clip when relevant.
- Compare the same player camera and route before and after. Inspect each image and read the final log. A successful process exit alone is insufficient.
- Separate development commands from shipping builds. Give test saves distinct slots and use isolated branches for concurrent work.
- Keep code and data close to their tests. Coordinate binary edits and record asset origins. Broken Sky uses Git LFS for large assets and retrieves the large world separately.

HexLand can apply these ideas to the existing Unreal bridge and capture tools. The upstream PowerShell launcher hardcodes Win64 paths and the documented build requires Windows and Visual Studio, so a direct copy would need a Mac launcher and separate validation. The native tournament capture already supplies a useful starting point.

## Licensing

The [code license](https://github.com/witnesstodark/broken-sky/blob/6d76844bbeaf478773c5150b855a810da20c7813/LICENSE) is MIT. [Art, text and sound](https://github.com/witnesstodark/broken-sky/blob/6d76844bbeaf478773c5150b855a810da20c7813/LICENSE-ART.md) are generally CC BY 4.0 with credit to Stefan Vaskevich, World of Oldcraft: The Broken Sky, and disclosure of changes. The license excludes third party items, Mixamo derived motion, certain AI outputs, Unreal itself and branding. Check [CREDITS.md](https://github.com/witnesstodark/broken-sky/blob/6d76844bbeaf478773c5150b855a810da20c7813/CREDITS.md) and individual terms before importing any asset. This review imported no upstream files into HexLand.

## Independent visual review

The [native](../experiments/engine-evaluation/unreal/tournament/evidence/native-aerial.png) and [hybrid](../experiments/engine-evaluation/unreal/tournament/evidence/hybrid-aerial.png) views show a playable island concept. The [hybrid village](../experiments/engine-evaluation/unreal/tournament/evidence/hybrid-village.png) has better architectural variety, while the [forest](../experiments/engine-evaluation/unreal/tournament/evidence/hybrid-forest.png) and [harbor](../experiments/engine-evaluation/unreal/tournament/evidence/hybrid-harbor.png) still expose major deficiencies.

Priority order

1. Forest crowns repeat smooth saturated cones at close range. Add varied species, visible trunks, undergrowth and more natural spacing.
2. Harbor geometry reads as disconnected decking and a small building. Stage a clearly visible ship alongside connected piers.
3. Ground cover appears in separate patches and the village roads look like flat ribbons. Improve continuous ground detail and path edges.
4. Fields and settlement clusters read weakly at aerial scale. Strengthen field rows, town silhouette and connecting routes.
5. The night view remains bright and local lamps appear overexposed. Improve sky exposure and use visible fixtures.
6. Mountain ridges resemble a smooth mound with isolated rocks. Add exposed rock faces and foothill transitions.

The island is a useful playable experiment. The [prior Three.js board](../experiments/engine-evaluation/results/standard-unreal/three-citiesKnights-developed-comparison.png) has richer small scale surface variety, and the [prior Unreal board](../experiments/engine-evaluation/results/standard-unreal/citiesKnights-parity-release.png) has stronger gameplay readability. These board views and the island have different layouts and cameras, so they cannot establish a matched visual win. The island falls short of professional ground level immersion. Human art approval and a matched motion review remain open.

## Concrete adoption decisions

| Upstream implementation | Classification | HexLand application |
| --- | --- | --- |
| [Forest thinning](https://github.com/witnesstodark/broken-sky/blob/6d76844bbeaf478773c5150b855a810da20c7813/game/Source/BrokenSky/World/BSForestThin.cpp), [world fill](https://github.com/witnesstodark/broken-sky/blob/6d76844bbeaf478773c5150b855a810da20c7813/game/Source/BrokenSky/World/BSWorldFill.cpp) | Architectural reference | Separate authored world input from environment dressing. Native PCG consumes an exported authoritative region here. The upstream world is not the HexLand hex graph. |
| [Hero animation](https://github.com/witnesstodark/broken-sky/blob/6d76844bbeaf478773c5150b855a810da20c7813/game/Source/BrokenSky/Animation/BSHeroAnimInstance.cpp), [ground fit](https://github.com/witnesstodark/broken-sky/blob/6d76844bbeaf478773c5150b855a810da20c7813/game/Source/BrokenSky/Animation/BSGroundFit.cpp) | Architectural reference | Keep locomotion, terrain fitting and accessory movement separable. The showcase uses existing clips and native CharacterMovement. Full upstream retargeting remains untested. |
| [Wardrobe](https://github.com/witnesstodark/broken-sky/blob/6d76844bbeaf478773c5150b855a810da20c7813/game/Source/BrokenSky/Gear/BSWardrobe.cpp), [back carry](https://github.com/witnesstodark/broken-sky/blob/6d76844bbeaf478773c5150b855a810da20c7813/game/Source/BrokenSky/Gear/BSBackCarry.cpp) | Architectural reference | Equipment attachment and wardrobe are separate concerns. The isolated showcase uses native components and a small RPG demo. Upstream item definitions and art are not imported. |
| [Loading screen](https://github.com/witnesstodark/broken-sky/blob/6d76844bbeaf478773c5150b855a810da20c7813/game/Source/BrokenSky/UI/SBSLoadingScreen.cpp) | Workflow reference | Preserve actual camera composition in illustrated targets. Candidate artwork is labeled as illustration and has no artificial loading delay. |
| [Test scenarios](https://github.com/witnesstodark/broken-sky/tree/6d76844bbeaf478773c5150b855a810da20c7813/game/Tools/Tests), [build tools](https://github.com/witnesstodark/broken-sky/tree/6d76844bbeaf478773c5150b855a810da20c7813/game/Tools) | Workflow reference | Capture named views, retain logs and completion markers, and verify images. The HexLand launch and capture scripts run on Mac. |
| [Networking](https://github.com/witnesstodark/broken-sky/tree/6d76844bbeaf478773c5150b855a810da20c7813/game/Source/BrokenSky/Net), [account tests](https://github.com/witnesstodark/broken-sky/tree/6d76844bbeaf478773c5150b855a810da20c7813/server/accounts/tests) | Not currently needed | Keep the TypeScript engine authoritative. The isolated experiment has no account service or multiplayer integration. |

The project uses Unreal 5.9 and organizes C++ by feature under
`game/Source/BrokenSky`, with content and source art stored separately.
Its setup and packaging scripts manage external assets. Its authored terrain,
character animation and UI depend on its own content and conventions.
The repo is MIT for code and separately licensed for art. No upstream code
or art was copied in this experiment.
