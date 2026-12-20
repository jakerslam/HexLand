# Studio Playbook V1

This playbook describes the studio process. HexLand-specific boundaries live in
[AGENTS.md](../../AGENTS.md) and the [world foundation](../world-foundation.md).
Use only the gates that fit the change. Record evidence alongside the work.

## Production loop

1. **Direct** Define the player experience and capture the current scene.
2. **Acquire** Check existing assets, native engine tools and licensed sources.
3. **Build** Implement the smallest useful change with a reproducible route.
4. **Review** Have a separate reviewer inspect the actual result where possible.
5. **Dogfood** Run the scene and identify the most noticeable remaining issue.
6. **Polish** Change that issue and repeat the locked comparison.
7. **Fortify** Test behavior, performance and regressions.
8. **Ship** Commit verified work and push the authorized branch.
9. **Reflect** Record measured results and update this playbook.

Use a focused Siege for a persistent visible defect. Use a Tournament when
several approaches genuinely warrant comparison. Use a Swarm only for work
with clear ownership and a single integration owner. Coordinate binary assets
and editor access explicitly.

## Technique lifecycle

Proposed techniques are ideas. Experimental techniques have a test underway.
Validated techniques have evidence of benefit. Standard techniques are the
default workflow. Deprecated techniques have been superseded. Rejected
techniques have evidence of unsuitability. Record the problem, prior approach,
implementation, effort, results, evidence, limitations and adoption decision
in [Experiments](EXPERIMENTS.md). Promote only demonstrated benefits.

## HexLand implementation

Keep the TypeScript engine authoritative and Three.js operational. Unreal
consumes shared topology through the bridge. Physical geography and visual
placement remain independent of game rules. Keep experimental maps isolated.
See [Quality gates](QUALITY-GATES.md) before replacing approved visuals.
