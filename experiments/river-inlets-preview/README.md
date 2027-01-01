# River inlets preview evidence

This branch keeps the natural channel profile opt-in through `?riverNaturalPreview=1`. Its width grows from the headwater toward the mouth with small deterministic variation; it stays within the prior maximum width. Classic remains the default.

## Playable bridge A/B/A

The current renderer revision was captured in the actual Traders & Barbarians Rivers game at seed 42851 after normal setup and a legal build on `perimeter:v:-2,-2|v:-4,-2`. The camera, viewport (1440×1000), fixed clear midday lighting, high graphics/water quality, reduced-motion setting, and saved state were held constant. A and B are classic and natural preview; the final A returns to classic. The view includes the full board and a closer bridge-area camera fit. The three reports have the same game-state hash (`9cfdefdb5b3c5bf6e6d67a91d0596f3274414b30b0f468bcad76bc9c7da0fc45`) and empty browser page-error lists.

Seed 42851 has five authoritative bridge connection IDs. The natural preview now snaps its rendering controls through each corresponding shared-edge midpoint and queries road spans from those same presentation curves. A renderer regression checks all five sites and the gameplay bridge deck geometry. An engine regression builds the first bridge through legal actions, round-trips the state through JSON, and verifies that the saved connection ID and bridge remain stable and that a duplicate action is rejected.

A separate source-direction test reverses a course and verifies that the mouth is detected at the start, the taper remains at the headwater, signed UV flow remains downstream, and a floating leaf travels toward the mouth. The independent classic-parity check compares the current default road span and all `position`, `normal`, `color`, and `uv` geometry attributes with `origin/main` exactly (seed 42 fixture).

## Earlier width pairs

The original strategic and closer pairs for seeds 42851 and 19427 document the width-profile change. The seed 19427 report records identical initial and saved state hashes (`ca8a5e9a701aab08e3cc8871f425b3a7e3feb1fd9f147129ff61673b214491c8`). These images predate the later canonical-edge alignment; use the bridge A/B/A captures above for the current crossing revision.

All browser captures use software rendering. They are visual evidence only and do not measure physical GPU frame time. The preview and its evidence remain local and await creative review; default and alpha behavior have not changed.
