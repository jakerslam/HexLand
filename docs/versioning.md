# Release versions

The visible version is derived from the baseline in `release-version.json` plus the number of Git commits after its baseline commit. Each subsequent commit increments the patch component. A push containing several commits advances by several patches. Rebuilding the same commit produces the same version.

The build ID remains the Git SHA and appears in Settings → About and diagnostics. The build-channel endpoint includes both the version and build ID.

CI checks out full Git history. Source archive builds must set `HEX_RELEASE_VERSION` to the version resolved from the exact source commit using `node scripts/release-version.mjs` in a full checkout. Builds without either history or this value fail with an explanation.

For a deliberate minor or major release, update `baseVersion` and `baseCommit` together in `release-version.json`, using an existing ancestor as the new baseline. The next commit advances the patch from that baseline.
