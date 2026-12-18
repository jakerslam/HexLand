# Rivers of Catan development scenario

The development menu exposes Rivers of Catan as the first experimental Traders & Barbarians scenario. The alpha menu remains locked until the expansion has broader validation.

The implementation uses the 2025 CATAN Traders & Barbarians rulebook, CN3089 v6.250701, pages 11–12. The official rulebook is available at https://www.catan.com/traders-barbarians. The board uses an authored river layout and seeded placement of the remaining terrain and number tokens. The exact printed river geometry and bridge-site layout still need comparison with the physical tiles.

Implemented features include bridge placement and limits, network connectivity, gold awards for river construction, wealth status, resource exchange with the supply, the shared 2/12 token, and ordinary save restoration. Bridges contribute to the longest route. The existing Road Building card cannot place a bridge.

Player-to-player gold trading, scenario-specific audio, a full visual review of river placement and additional Traders & Barbarians scenarios remain open. Development simulation results are recorded in [the standard modes benchmark](benchmarks/standard-modes-2026-12.json). They do not establish full rule parity.

Run the focused fixtures with `node --import tsx --test packages/engine/test/rivers.test.ts`. Run the simulation with `pnpm --filter @hexlands/simulator exec tsx src/benchmark.ts tradersBarbarians 100 60000`.
