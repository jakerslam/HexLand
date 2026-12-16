# Nautical navigation

The sailing controller runs in board coordinates. It builds a cached clearance map from the terrain's rounded tile outlines and the same beach samples and width used by the renderer. The controller checks the oriented hull over swept poses, forecasts inertial turns, and chooses a single heading for each boat. It follows an offshore circuit, with occasional gradual changes to the offshore lane. Ships use a consistent passing side and retain avoidance headings briefly. A stalled vessel commits to a recovery heading before joining its route again.

## Inspecting a scenario

Open the game with `?nauticalDebug=1` to show the board-space overlay. Orange marks the terrain shoreline and cyan the outside of the beach. Purple shows the route and waypoint, yellow the hull, green the velocity, pink the desired heading, and orange the predicted arc. The label shows navigation state, coast clearance, and recovery information. The world seed determines the route variation.

## Reproducing the checks

From the repository root:

```sh
pnpm exec tsx --test packages/renderer/test/nautical.test.ts
pnpm exec tsx packages/renderer/scripts/nautical-report.ts
```

The report runs 100 seeds for 120 simulated seconds with two vessels each. Recoveries still active at the end are followed for another 30 seconds. [Results](seeded-results.json) distinguish accepted overlaps from rejected moves. The scripted playback files record the same controller's positions and headings in board coordinates:

- [Cruising](cruising.svg)
- [Coastline avoidance](coastline-avoidance.svg)
- [Vessel avoidance](vessel-avoidance.svg)
- [Stall recovery](stall-recovery.svg)

The recovery playback simulates a temporary loss of propulsion. The SVGs animate recorded simulation samples and can be opened in a browser. They are controller playbacks, not captures of the 3D renderer.

## Results

The 100-seed run recorded zero coast or vessel overlaps, zero rejected moves, and zero emergency position corrections. Of 27 recovery events, 21 finished within 120 seconds and the remaining six resolved during the 30-second follow-up. The maximum turn rate was 0.18 rad/s and average speed was 0.147 board units/s.

A local Node run of 3,600 fleet steps with two boats averaged approximately 0.10 ms per step. This measures navigation only; full browser rendering performance depends on the device. The live board and the optional diagnostic overlay were also inspected in the browser.
