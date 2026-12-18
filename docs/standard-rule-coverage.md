# Standard modes rule coverage

This index tracks rule-level evidence. A linked test covers the named behavior only. Browser smoke checks and simulations do not establish complete official parity. Manual evidence is listed only where a specific rule has a recorded inspection.

## Reference editions

- [Base game, English 2025, CN3081](https://www.catan.com/sites/default/files/2025-03/CN3081%20CATAN%E2%80%93The%20Game%20Rulebook%20secure%20%281%29.pdf)
- [Seafarers, English 2025, CN3083](https://www.catan.com/sites/default/files/2025-03/CN3083%20CATAN%E2%80%93Seafarers%20Rulebook%202025%20secured%20reduced.pdf)
- [Cities & Knights, English 2025, CN3087](https://www.catan.com/sites/default/files/2025-03/CN3087%20%20CATAN%E2%80%93Cities%26Knights_%20Rulebook.pdf)
- [Traders & Barbarians, English 2025, CN3089](https://www.catan.com/sites/default/files/2025-04/CN3089%20CATAN%20%E2%80%93%20T%26B%20Rulebook.pdf)
- [The Caravans, English 2020](https://cdn.svc.asmodee.net/production-asmodeeca/uploads/2023/07/catan-t_b_2020_rule_book_200820.pdf).
- [Explorers & Pirates, English 2020](https://www.catan.com/sites/default/files/2021-06/catan_e_p_2020_merged_200707.pdf) and [official clarifications](https://www.catan.com/faq/explorer-pirates).
- Other clarifications are linked from the [official rules index](https://www.catan.com/understand-catan/game-rules).

## Status and evidence

**Verified** means the specific behavior has a targeted automated regression against the stated rule. **Implemented, unverified** means implementation exists but the named rule needs a dedicated parity check. **Partial** means known gaps remain. **Adapted** identifies an intentional difference. **Missing** means no implementation is established. No status implies a physical tabletop or independent human review. A dash means no dedicated evidence is recorded. Browser and simulation reports are linked in the mode reports below.

Implementation links point to the owning module; command validation and state transitions for the first four modes also live in [index.ts](../packages/engine/src/index.ts). Tests are relative to the repository. Manual evidence is linked where available.

## Classic

ID / scenario | Expected behavior | Implementation | Automated evidence | Manual evidence | Status / deviations
---|---|---|---|---|---
CL-01 · Base | Generate the standard terrain and number distribution | [index.ts](../packages/engine/src/index.ts) | — | — | Implemented, unverified
CL-02 · Base | Place settlements and roads in reverse setup order | [index.ts](../packages/engine/src/index.ts) | [classicRules.test.ts](../packages/engine/test/classicRules.test.ts) | — | Verified
CL-03 · Base | Keep settlements separated by at least one edge | [index.ts](../packages/engine/src/index.ts) | [classicRules.test.ts](../packages/engine/test/classicRules.test.ts) | — | Verified
CL-04 · Base | Extend roads from an owned connection, respecting opposing structures | [index.ts](../packages/engine/src/index.ts) | — | — | Implemented, unverified
CL-05 · Base | Pay construction costs and respect piece supplies | [index.ts](../packages/engine/src/index.ts) | — | — | Implemented, unverified
CL-06 · Base | Produce by number and structure level; robber blocks production | [index.ts](../packages/engine/src/index.ts) | — | — | Implemented, unverified
CL-07 · Base | A sole recipient takes remaining bank cards during shortage | [index.ts](../packages/engine/src/index.ts) | [productionShortage.test.ts](../packages/engine/test/productionShortage.test.ts) | — | Verified
CL-08 · Base | Multiple recipients receive none of a scarce resource | [index.ts](../packages/engine/src/index.ts) | [productionShortage.test.ts](../packages/engine/test/productionShortage.test.ts) | — | Verified
CL-09 · Base | Roll two independent six-sided dice with seeded randomness | [index.ts](../packages/engine/src/index.ts) | — | — | Implemented, unverified
CL-10 · Base | On seven discard above the hand limit before moving robber | [index.ts](../packages/engine/src/index.ts) | [classicRobber.test.ts](../packages/engine/test/classicRobber.test.ts) | — | Verified · Odd hand sizes, nonactive discards and single discard per player.
CL-11 · Base | Move robber to another land tile and steal from an eligible opponent | [index.ts](../packages/engine/src/index.ts) | [classicRobber.test.ts](../packages/engine/test/classicRobber.test.ts) | — | Verified · Different hex, eligible victim and deterministic single-card transfer.
CL-12 · Base | Permit domestic trades only with consent and legal resources | [index.ts](../packages/engine/src/index.ts) | [playerTrade.test.ts](../apps/simulator/test/playerTrade.test.ts) | — | Implemented, unverified
CL-13 · Base | Apply bank and occupied port exchange rates | [index.ts](../packages/engine/src/index.ts) | [classicBankTrade.test.ts](../packages/engine/test/classicBankTrade.test.ts) | — | Verified · Port ownership, specific rates and bank shortages.
CL-14 · Base | Buy development cards and enforce play timing and limits | [index.ts](../packages/engine/src/index.ts) | [classicRules.test.ts](../packages/engine/test/classicRules.test.ts) | — | Implemented, unverified · Action card timing tested; purchase coverage pending
CL-15 · Base | Resolve roads, monopoly, year of plenty, knights and victory cards | [index.ts](../packages/engine/src/index.ts) | — | — | Implemented, unverified
CL-16 · Base | Award longest route at five, respecting interruption and ties | [index.ts](../packages/engine/src/index.ts) | [awardTies.test.ts](../packages/engine/test/awardTies.test.ts) | — | Verified
CL-17 · Base | Award largest army at three played knights and retain ties | [index.ts](../packages/engine/src/index.ts) | [awardTies.test.ts](../packages/engine/test/awardTies.test.ts) | — | Verified
CL-18 · Base | Declare victory on the active player’s turn at the target | [index.ts](../packages/engine/src/index.ts) | [classicTurnVictory.test.ts](../packages/engine/test/classicTurnVictory.test.ts) | — | Verified · Off-turn trade responses and next-turn checks covered
CL-19 · Base | Advance turns only after required decisions | [index.ts](../packages/engine/src/index.ts) | — | — | Implemented, unverified
CL-20 · Base | Restore saved commands without changing seeded outcomes | [replay.ts](../packages/engine/src/replay.ts), [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Replay fixture exercises shared engine through Cities & Knights.
## Seafarers

ID / scenario | Expected behavior | Implementation | Automated evidence | Manual evidence | Status / deviations
---|---|---|---|---|---
SF-01 · All | Build ships on legal sea edges connected to owned structures | [maritimeRoutes.ts](../packages/engine/src/maritimeRoutes.ts), [index.ts](../packages/engine/src/index.ts) | [shippingLoops.test.ts](../packages/engine/test/shippingLoops.test.ts) | — | Implemented, unverified
SF-02 · All | Move only an open ship once per turn | [maritimeRoutes.ts](../packages/engine/src/maritimeRoutes.ts), [index.ts](../packages/engine/src/index.ts) | [shippingLoops.test.ts](../packages/engine/test/shippingLoops.test.ts) | — | Implemented, unverified · Loop endpoint cases covered.
SF-03 · All | A single-settlement loop leaves its adjacent ships open | [maritimeRoutes.ts](../packages/engine/src/maritimeRoutes.ts) | [shippingLoops.test.ts](../packages/engine/test/shippingLoops.test.ts) | — | Verified
SF-04 · All | Roads and ships connect through an owned settlement | [maritimeRoutes.ts](../packages/engine/src/maritimeRoutes.ts), [index.ts](../packages/engine/src/index.ts) | — | — | Implemented, unverified
SF-05 · All | Gold terrain gives flexible bank production | [index.ts](../packages/engine/src/index.ts) | [pirateIslands.test.ts](../packages/engine/test/pirateIslands.test.ts) | — | Verified
SF-06 · New Shores | Use printed terrain, discs, ports and starting markers | [headingNewShores.ts](../packages/engine/src/headingNewShores.ts) | [newShores.test.ts](../packages/engine/test/newShores.test.ts) | — | Verified
SF-07 · Four Islands | Shuffle within the island groups and place legal discs and ports | [fourIslands.ts](../packages/engine/src/fourIslands.ts) | [fourIslands.test.ts](../packages/engine/test/fourIslands.test.ts) | — | Verified
SF-08 · Fog Islands | Reveal concealed land and numbers on discovery | [index.ts](../packages/engine/src/index.ts) | [fogIslands.test.ts](../packages/engine/test/fogIslands.test.ts) | — | Verified · Local client contains hidden world data.
SF-09 · Through the Desert | Award each marked region once per player | [throughDesert.ts](../packages/engine/src/throughDesert.ts) | [throughDesert.test.ts](../packages/engine/test/throughDesert.test.ts) | — | Verified
SF-10 · Forgotten Tribe | Collect supplies once and place held ports legally | [forgottenTribe.ts](../packages/engine/src/forgottenTribe.ts), [index.ts](../packages/engine/src/index.ts) | [forgottenTribe.test.ts](../packages/engine/test/forgottenTribe.test.ts) | — | Verified
SF-11 · Cloth for Catan | Distribute finite village cloth and score pairs | [clothTrade.ts](../packages/engine/src/clothTrade.ts), [index.ts](../packages/engine/src/index.ts) | [clothIslands.test.ts](../packages/engine/test/clothIslands.test.ts) | — | Verified · Fixed and variable setup covered by the Cloth fixtures.
SF-12 · Cloth for Catan | End after depletion and break ties by cloth | [clothTrade.ts](../packages/engine/src/clothTrade.ts) | [clothIslands.test.ts](../packages/engine/test/clothIslands.test.ts) | — | Verified
SF-13 · Pirate Islands | Use printed starts and shortest nonbranching routes | [pirateIslands.ts](../packages/engine/src/pirateIslands.ts), [navalScenario.ts](../packages/engine/src/navalScenario.ts) | [pirateIslands.test.ts](../packages/engine/test/pirateIslands.test.ts), [navalBeachheads.test.ts](../packages/engine/test/navalBeachheads.test.ts) | — | Verified
SF-14 · Pirate Islands | Resolve fleet encounters and fortress conquest | [navalScenario.ts](../packages/engine/src/navalScenario.ts), [index.ts](../packages/engine/src/index.ts) | [navalBeachheads.test.ts](../packages/engine/test/navalBeachheads.test.ts) | — | Implemented, unverified · Frame represented by extra sea cells.
SF-15 · Wonders | Claim exclusively and pay staged costs with prerequisites | [wondersOfCatan.ts](../packages/engine/src/wondersOfCatan.ts), [index.ts](../packages/engine/src/index.ts) | [wondersOfCatan.test.ts](../packages/engine/test/wondersOfCatan.test.ts) | — | Verified
SF-16 · New World | Place separated ports in turn and score non-home islands once | [newWorld.ts](../packages/engine/src/newWorld.ts) | [newWorld.test.ts](../packages/engine/test/newWorld.test.ts) | [Desktop](evidence/new-world-ports/desktop.png) · [Mobile](evidence/new-world-ports/mobile.png) | Verified · Player-led web setup and automatic programmatic setup covered.
## Cities & Knights

ID / scenario | Expected behavior | Implementation | Automated evidence | Manual evidence | Status / deviations
---|---|---|---|---|---
CK-01 · All | Start with one settlement and one city in reverse order | [citiesKnights.ts](../packages/engine/src/citiesKnights.ts), [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Verified
CK-02 · All | Produce commodities from qualifying cities | [citiesKnights.ts](../packages/engine/src/citiesKnights.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Verified
CK-03 · All | Trade goods at eligible rates with consent for player trades | [citiesKnights.ts](../packages/engine/src/citiesKnights.ts), [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Verified
CK-04 · All | Resolve the event die before numbered production | [citiesKnights.ts](../packages/engine/src/citiesKnights.ts), [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified
CK-05 · All | Charge 1–5 commodities for development levels | [citiesKnights.ts](../packages/engine/src/citiesKnights.ts), [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Verified
CK-06 · All | Unlock track abilities and transfer metropolises at level five | [citiesKnights.ts](../packages/engine/src/citiesKnights.ts), [citiesMilitary.ts](../packages/engine/src/citiesMilitary.ts), [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Transfer and cost fixtures exist.
CK-07 · All | Recruit, activate and promote knights subject to supply and timing | [citiesMilitary.ts](../packages/engine/src/citiesMilitary.ts), [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified
CK-08 · All | Move and displace knights along connected roads | [citiesMilitary.ts](../packages/engine/src/citiesMilitary.ts), [index.ts](../packages/engine/src/index.ts) | [knightMovement.test.ts](../packages/engine/test/knightMovement.test.ts) | — | Verified
CK-09 · All | Interrupt routes at opposing active knights | [citiesMilitary.ts](../packages/engine/src/citiesMilitary.ts), [index.ts](../packages/engine/src/index.ts) | — | — | Implemented, unverified
CK-10 · All | Evict the robber using an eligible active knight | [citiesMilitary.ts](../packages/engine/src/citiesMilitary.ts), [index.ts](../packages/engine/src/index.ts) | — | — | Implemented, unverified
CK-11 · All | Walls increase discard limit and are lost with pillaged cities | [citiesKnights.ts](../packages/engine/src/citiesKnights.ts), [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified
CK-12 · All | Compare barbarian strength with active defense and resolve pillaging | [citiesMilitary.ts](../packages/engine/src/citiesMilitary.ts), [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Tie and protection interactions need further independent review.
CK-13 · All | Award defenders and deactivate participating knights | [citiesMilitary.ts](../packages/engine/src/citiesMilitary.ts), [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified
CK-14 · All | Draw progress cards by track level and red die, enforce hand limit | [citiesKnights.ts](../packages/engine/src/citiesKnights.ts), [index.ts](../packages/engine/src/index.ts) | [progressHandLimit.test.ts](../packages/engine/test/progressHandLimit.test.ts) | — | Implemented, unverified · Active/passive overflow timing and immediate VP reward tested.
CK-15 · All | Resolve each progress card through its required decisions | [citiesKnights.ts](../packages/engine/src/citiesKnights.ts), [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Command-level smoke fixtures do not cover every interaction.
CK-16 · All | Merchant owner receives the applicable exchange benefit and point | [citiesKnights.ts](../packages/engine/src/citiesKnights.ts), [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Bank exchange and expiry tested.
CK-17 · All | Protect metropolises and award points to their owners | [citiesMilitary.ts](../packages/engine/src/citiesMilitary.ts), [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified
CK-18 · All | Win at the active-player victory threshold | [index.ts](../packages/engine/src/index.ts) | — | — | Implemented, unverified
### Progress card effects

The [per-card command smoke test](../packages/engine/test/citiesKnights.test.ts) exercises each playable effect. Multi-step interactions and hidden-information boundaries still need dedicated fixtures. Card identifiers and descriptions live in [content](../packages/content/src/citiesKnights.ts).

ID / scenario | Expected behavior | Implementation | Automated evidence | Manual evidence | Status / deviations
---|---|---|---|---|---
CK-science-alchemy · science | Choose numbered dice before rolling | [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Interaction coverage pending
CK-science-crane · science | Reduce an improvement cost and announce a newly placed metropolis | [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Level-four placement event tested; other interactions pending
CK-science-engineering · science | Build a wall without paying | [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Interaction coverage pending
CK-science-inventor · science | Exchange eligible number tokens | [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Interaction coverage pending
CK-science-irrigation · science | Collect wheat from fields | [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Interaction coverage pending
CK-science-medicine · science | Upgrade a settlement at reduced cost | [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Interaction coverage pending
CK-science-mining · science | Collect ore from mountains | [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Interaction coverage pending
CK-science-roadBuilding · science | Place free connected roads | [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Interaction coverage pending
CK-science-smithing · science | Promote eligible knights | [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Interaction coverage pending
CK-science-printing · science | Score a victory point immediately | [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Interaction coverage pending
CK-trade-commercialHarbor · trade | Exchange a resource for an opponent’s commodity | [index.ts](../packages/engine/src/index.ts) | [commercialHarbor.test.ts](../packages/engine/test/commercialHarbor.test.ts) | — | Partial · Turn-long offers, per-opponent limits and expiry tested.
CK-trade-guildDues · trade | Commit before inspecting a higher-scoring player’s goods and take two available cards | [index.ts](../packages/engine/src/index.ts) | [guildDues.test.ts](../packages/engine/test/guildDues.test.ts) | [Desktop](evidence/guild-dues/committed-choice.png) | Verified · Invalid selections and replay tested.
CK-trade-merchant · trade | Place the merchant and transfer its benefits | [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Desert placement and water rejection tested; other interactions pending
CK-trade-merchantFleet · trade | Exchange a chosen good at 2:1 | [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Interaction coverage pending
CK-trade-resourceMonopoly · trade | Collect a chosen resource from opponents | [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Interaction coverage pending
CK-trade-tradeMonopoly · trade | Collect a chosen commodity from opponents | [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Interaction coverage pending
CK-politics-diplomacy · politics | Remove an open road and optionally replace an owned road | [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Interaction coverage pending
CK-politics-encouragement · politics | Activate eligible inactive knights | [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Interaction coverage pending
CK-politics-espionage · politics | Inspect an opponent’s cards after playing Espionage, then take one | [index.ts](../packages/engine/src/index.ts) | [espionage.test.ts](../packages/engine/test/espionage.test.ts) | — | Verified · Card choice follows commitment; replay and invalid choices tested.
CK-politics-intrigue · politics | Displace an opposing knight on an eligible road | [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Interaction coverage pending
CK-politics-sabotage · politics | Require eligible opponents to discard goods | [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Interaction coverage pending
CK-politics-taxation · politics | Move the robber and collect eligible goods | [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Interaction coverage pending
CK-politics-treason · politics | Resolve opposing knight removal and placement | [index.ts](../packages/engine/src/index.ts) | [deserter.test.ts](../packages/engine/test/deserter.test.ts) | — | Partial · Active and inactive transfer readiness verified against the [official FAQ](https://www.catan.com/faq/cities-knights); other interactions pending.
CK-politics-constitution · politics | Score a victory point immediately | [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Interaction coverage pending
CK-politics-wedding · politics | Receive goods from higher-scoring opponents | [index.ts](../packages/engine/src/index.ts) | [citiesKnights.test.ts](../packages/engine/test/citiesKnights.test.ts) | — | Implemented, unverified · Interaction coverage pending

## Traders & Barbarians

ID / scenario | Expected behavior | Implementation | Automated evidence | Manual evidence | Status / deviations
---|---|---|---|---|---
TB-01 · Rivers | Generate connected rivers with shared 2/12 token | [rivers.ts](../packages/engine/src/rivers.ts) | [rivers.test.ts](../packages/engine/test/rivers.test.ts) | — | Verified
TB-02 · Rivers | Build bridges for resources and collect gold | [rivers.ts](../packages/engine/src/rivers.ts), [index.ts](../packages/engine/src/index.ts) | [rivers.test.ts](../packages/engine/test/rivers.test.ts) | — | Verified
TB-03 · Rivers | Limit gold purchases and score wealth or poverty | [rivers.ts](../packages/engine/src/rivers.ts), [index.ts](../packages/engine/src/index.ts) | [rivers.test.ts](../packages/engine/test/rivers.test.ts) | — | Verified
TB-04 · Fishermen | Collect and spend fish tokens according to legal costs | [fishing.ts](../packages/engine/src/fishing.ts), [index.ts](../packages/engine/src/index.ts) | [fishing.test.ts](../packages/engine/test/fishing.test.ts) | — | Verified
TB-05 · Fishermen | Pass the Old Boot to an eligible player | [fishing.ts](../packages/engine/src/fishing.ts) | [fishing.test.ts](../packages/engine/test/fishing.test.ts) | — | Verified
TB-06 · Caravans | Extend unbranched trains from the oasis | [merchantTrains.ts](../packages/engine/src/merchantTrains.ts) | [merchantTrains.test.ts](../packages/engine/test/merchantTrains.test.ts) | — | Implemented, unverified · Separate Caravans scenario with original camel model; board geometry needs independent review.
TB-07 · Caravans | Vote at turn end and resolve tied bids | [merchantTrains.ts](../packages/engine/src/merchantTrains.ts), [index.ts](../packages/engine/src/index.ts) | [merchantTrains.test.ts](../packages/engine/test/merchantTrains.test.ts) | — | Implemented, unverified · Bids precede whole-bid assignments. Players can discuss choices between assignments.
TB-08 · Barbarian Attack | Advance barbarians and resolve knight encounters | [barbarianAttack.ts](../packages/engine/src/barbarianAttack.ts), [index.ts](../packages/engine/src/index.ts) | [barbarianAttack.test.ts](../packages/engine/test/barbarianAttack.test.ts) | — | Implemented, unverified
TB-09 · Barbarian Attack | Resolve conquest, prisoners and liberated sites | [barbarianAttack.ts](../packages/engine/src/barbarianAttack.ts), [index.ts](../packages/engine/src/index.ts) | [barbarianAttack.test.ts](../packages/engine/test/barbarianAttack.test.ts) | — | Implemented, unverified
TB-10 · Traders & Barbarians | Move wagons along roads with movement costs and obstructions | [tradersTrade.ts](../packages/engine/src/tradersTrade.ts), [index.ts](../packages/engine/src/index.ts) | [tradersTrade.test.ts](../packages/engine/test/tradersTrade.test.ts) | — | Verified
TB-11 · Traders & Barbarians | Pick up and deliver commodities, score once and upgrade wagons | [tradersTrade.ts](../packages/engine/src/tradersTrade.ts) | [tradersTrade.test.ts](../packages/engine/test/tradersTrade.test.ts) | — | Implemented, unverified · Pickup and delivery automatic; generated layout adapted.
TB-12 · Traders & Barbarians | Exchange gold within purchase limits | [tradersTrade.ts](../packages/engine/src/tradersTrade.ts), [index.ts](../packages/engine/src/index.ts) | [tradersTrade.test.ts](../packages/engine/test/tradersTrade.test.ts) | — | Implemented, unverified
## Explorers & Pirates

ID / scenario | Expected behavior | Implementation | Automated evidence | Manual evidence | Status / deviations
---|---|---|---|---|---
EP-01 · All | Place starting harbor, settler and ship in legal positions | [explorationScenarios.ts](../packages/engine/src/explorationScenarios.ts), [explorationTransport.ts](../packages/engine/src/explorationTransport.ts) | [explorationScenarios.test.ts](../packages/engine/test/explorationScenarios.test.ts) | — | Implemented, unverified · Land Ho printed starts tested; other geometry needs review.
EP-02 · All | Move ships within turn allowance and stop on discovery | [explorationTransport.ts](../packages/engine/src/explorationTransport.ts) | [explorationTransport.test.ts](../packages/engine/test/explorationTransport.test.ts) | — | Verified
EP-03 · All | Reveal unknown terrain and award discovery once | [explorationTransport.ts](../packages/engine/src/explorationTransport.ts) | [explorationTransport.test.ts](../packages/engine/test/explorationTransport.test.ts) | — | Verified
EP-04 · All | Conceal hidden terrain, other wallets and token order in player views | [explorationTransport.ts](../packages/engine/src/explorationTransport.ts) | [explorationTransport.test.ts](../packages/engine/test/explorationTransport.test.ts) | — | Verified · Local saves contain authoritative state.
EP-05 · All | Load cargo within capacity and prohibit direct ship transfer | [explorationTransport.ts](../packages/engine/src/explorationTransport.ts) | [explorationTransport.test.ts](../packages/engine/test/explorationTransport.test.ts) | — | Verified
EP-06 · Land Ho! | Deploy settler to establish a legal settlement | [explorationTransport.ts](../packages/engine/src/explorationTransport.ts) | [explorationTransport.test.ts](../packages/engine/test/explorationTransport.test.ts) | — | Verified
EP-07 · All | Build harbors and ships at eligible coastal locations | [explorationTransport.ts](../packages/engine/src/explorationTransport.ts) | [explorationTransport.test.ts](../packages/engine/test/explorationTransport.test.ts) | — | Implemented, unverified · New ships require an empty edge; moving ships may share an edge. [2025 mission guide, p. 6](https://www.catan.com/sites/default/files/2025-04/CN3085%20CATAN%20%E2%80%93%20E%26P%20Missions.pdf)
EP-08 · All | Exchange gold and resources within turn limits | [explorationTransport.ts](../packages/engine/src/explorationTransport.ts) | [explorationTransport.test.ts](../packages/engine/test/explorationTransport.test.ts) | — | Verified
EP-09 · All | Spend wool once per ship to increase movement | [explorationTransport.ts](../packages/engine/src/explorationTransport.ts) | [explorationTransport.test.ts](../packages/engine/test/explorationTransport.test.ts) | — | Verified
EP-10 · Pirate Lairs | Pay pirate tribute once per ship per turn | [explorationTransport.ts](../packages/engine/src/explorationTransport.ts) | [explorationTransport.test.ts](../packages/engine/test/explorationTransport.test.ts) | — | Verified
EP-11 · Pirate Lairs | Resolve lair contributions, capture and rewards | [explorationMissions.ts](../packages/engine/src/explorationMissions.ts), [explorationTransport.ts](../packages/engine/src/explorationTransport.ts) | [explorationTransport.test.ts](../packages/engine/test/explorationTransport.test.ts), [explorationMissions.test.ts](../packages/engine/test/explorationMissions.test.ts) | — | Implemented, unverified · Contribution rewards are paid at movement-phase end in clockwise order, as in the [2025 mission guide, p. 12](https://www.catan.com/sites/default/files/2025-04/CN3085%20CATAN%20%E2%80%93%20E%26P%20Missions.pdf).
EP-12 · Fish for Catan | Roll and catch fish, then deliver cargo at the two marked Council anchors | [explorationMissions.ts](../packages/engine/src/explorationMissions.ts), [explorationTransport.ts](../packages/engine/src/explorationTransport.ts) | [explorationTransport.test.ts](../packages/engine/test/explorationTransport.test.ts), [explorationScenarios.test.ts](../packages/engine/test/explorationScenarios.test.ts) | — | Implemented, unverified · Two anchor vertices match the [2025 mission guide](https://www.catan.com/sites/default/files/2025-04/CN3085%20CATAN%20%E2%80%93%20E%26P%20Missions.pdf), page 15.
EP-13 · Spices for Catan | Deliver spice and apply friendship advantages | [explorationMissions.ts](../packages/engine/src/explorationMissions.ts), [explorationTransport.ts](../packages/engine/src/explorationTransport.ts) | [explorationTransport.test.ts](../packages/engine/test/explorationTransport.test.ts), [explorationMissions.test.ts](../packages/engine/test/explorationMissions.test.ts) | — | Implemented, unverified
EP-14 · Explorers & Pirates | Combine mission scoring and reach scenario victory target | [explorationMissions.ts](../packages/engine/src/explorationMissions.ts), [explorationTransport.ts](../packages/engine/src/explorationTransport.ts) | [explorationTransport.test.ts](../packages/engine/test/explorationTransport.test.ts) | — | Implemented, unverified
EP-15 · All | Replay valid commands and reject invalid actions atomically | [explorationTransport.ts](../packages/engine/src/explorationTransport.ts) | [explorationTransport.test.ts](../packages/engine/test/explorationTransport.test.ts) | — | Verified

Pirate placement requires an eligible victim when one exists. A single victim is
selected automatically; multiple victims require a choice. The player view
exposes eligible owners and ship locations without revealing resource types.
The [2025 mission guide](https://www.catan.com/sites/default/files/2025-04/CN3085%20CATAN%20%E2%80%93%20E%26P%20Missions.pdf)
describes the placement and theft sequence on page 10.

## Validation evidence and remaining work

- [Seafarers parity](seafarers-parity.md), [Cities & Knights parity](cities-knights-parity.md), [Traders & Barbarians reports](traders-barbarians-readiness.md), [Explorers & Pirates report](explorers-pirates.md).
- [Browser and performance evidence](phase2-validation.md) covers selected interfaces. [Scenario previews](scenario-previews.md) document setup inspection. These do not establish complete manual playthroughs for each rule.
- Priorities include Classic edge-case fixtures, all progress-card interactions, official scenario geometry, and full desktop/mobile matches. Compare each row with the applicable rulebook before promoting its status.

### Progress-card timing and no-effect plays

[Hand-limit and victory-card fixtures](../packages/engine/test/progressHandLimit.test.ts) cover active and passive overflow and immediate VP rewards. [No-benefit fixtures](../packages/engine/test/noBenefitProgress.test.ts) cover cards that can be played without an applicable target. The [2025 rulebook](https://www.catan.com/sites/default/files/2025-03/CN3087%20CATAN%E2%80%93Cities%26Knights_%20Rulebook.pdf#page=10) allows a played card to have no benefit. AI avoids these no-effect plays when it can retain the card.
