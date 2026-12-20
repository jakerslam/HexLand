# Native capture runner

Adapted from [World of Oldcraft: The Broken Sky run_game.ps1](https://github.com/witnesstodark/broken-sky/blob/6d76844bbeaf478773c5150b855a810da20c7813/game/Tools/run_game.ps1), MIT. Original license included in BROKEN-SKY-LICENSE.txt. The Python adaptation runs on macOS, checks for a newly written capture, bounds runtime, logs output and cleans up the process. It accepts an explicit command so callers retain their own map, camera and seed configuration. It does not validate image content or replace visual review.
