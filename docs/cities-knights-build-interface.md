# Cities & Knights construction interface

The build drawer contains one card per player-level development track. Cards show the current level, next building and commodity cost. Selecting one opens the shared upgrade dialog with current and next artwork, benefits, cost, available inventory, and the engine's rejection reason. A metropolis location is requested only when the upgrade can establish or transfer one. The same dialog opens from the city's inspection view.

The models use the building names requested for HexLand. The 2025 English CATAN rulebook (CN3087, page 3) names trade level 5 Great Exchange, politics levels 2/4/5 Embassy, Courthouse and High Assembly, and science level 1 School. The dialog also shows those rulebook names where they differ. These presentation names do not change costs or benefits. [Rulebook](https://www.catan.com/sites/default/files/2025-03/CN3087%20%20CATAN%E2%80%93Cities%26Knights_%20Rulebook.pdf)

## Evidence

- [Desktop build drawer](evidence/ck-build-desktop.png) and [mobile](evidence/ck-build-mobile.png)
- [Desktop upgrade](evidence/ck-upgrade-desktop.png) and [mobile](evidence/ck-upgrade-mobile.png)
- [Completed upgrade](evidence/ck-upgrade-completed-desktop.png) and [mobile](evidence/ck-upgrade-completed-mobile.png)
- [World presentation](evidence/ck-development-world-desktop.png) and [mobile](evidence/ck-development-world-mobile.png)

The [browser check](../scripts/cities-development-browser-check.ts) uses a seeded save and tests opening, upgrading and dialog focus. The [unlocks check](../scripts/cities-development-unlocks-browser-check.ts) covers multiple city selection and maximum level. [Engine fixtures](../packages/engine/test/citiesKnights.test.ts) cover costs, city prerequisites, transfer and pillaged cities. Mobile evidence uses a landscape-emulated browser. Physical-device review remains open.
