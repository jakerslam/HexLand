# Traders & Barbarians status

All five scenarios have experimental development-build gameplay. Private alpha remains gated. The scenario implementations have automated tests and seeded AI simulations, with remaining parity and presentation limitations described in their individual reports.

| Scenario | Implementation and evidence |
| --- | --- |
| Rivers of Catan | [Rivers](traders-barbarians-rivers.md) · bridges, gold, wealth and poverty scoring |
| Merchant Trains | [Merchant Trains](merchant-trains.md) · shared routes, voting and scoring |
| Fishermen of Catan | [Fishermen](fishermen.md) · fishing grounds, tokens and Old Boot |
| Barbarian Attack | [Barbarian Attack](barbarian-attack.md) · coastal movement, knights and capture |
| Traders & Barbarians | [Wagon deliveries](traders-trade.md) · cargo, movement, upgrades and gold |

The implementations use the 2025 English expansion rulebook, with scenario-specific adaptations documented in the linked reports. Full official parity and physical-device testing remain unverified. Local simulation results do not establish rules parity.

World owns topology. Engine owns scenario state and validated commands. AI submits commands through the engine. Renderer consumes state for visual presentation. Gold, cargo and movement rules remain specific to each scenario.
