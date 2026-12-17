# Private alpha deployment

## Current status

The repository produces a local static alpha build. No hosting deployment or Access policy has been created or verified. There is no private testing URL yet. Publishing requires a Cloudflare account, project permissions and an access policy configured by the account owner.

## Build channels

- Development is the default. `pnpm --filter @hexlands/web dev` includes the studios. `pnpm --filter @hexlands/web build` creates a development-channel static build.
- `pnpm --filter @hexlands/web run build:alpha` produces the player build in `apps/web/dist`. Studio navigation and its lazy JavaScript chunks are omitted. Experimental modes are labeled. Build ID defaults to the Git revision, with `HEX_BUILD_ID` or `CF_PAGES_COMMIT_SHA` overrides.
- CI validates development pushes and pull requests. The manually dispatched alpha-artifact workflow builds an artifact from the selected revision. Configure required reviewers on the GitHub `private-alpha` environment before relying on it as an approval gate. The workflow does not deploy.
- Public files are copied into the build, including some studio-only assets. They are downloaded on demand by the browser. Source Blender files are outside the public directory. The current main JavaScript bundle still includes all game modes.

## Cloudflare Pages setup

1. Create a Pages project using a temporary, non-game placeholder. Do not upload HexLand or connect an auto-deploying branch yet.
2. In the Cloudflare dashboard enable Access for previews. Configure an allow policy for the tester email addresses. Protect the production `<project>.pages.dev` hostname separately using the steps in [Cloudflare's known issues](https://developers.cloudflare.com/pages/platform/known-issues/). Protect each custom hostname as well. Preview protection alone does not cover production.
3. Test both allowed and denied identities on every hostname, including preview URLs. Check in a signed-out browser that the placeholder cannot be viewed. Confirm the policy is active before uploading the game.
4. Configure the GitHub environment approval and manually dispatch the alpha artifact workflow on the approved revision. Download the approved artifact. Upload it to the protected project with `npx wrangler pages deploy <artifact-directory> --project-name <project>` using an authorized Cloudflare account. Verify the actual returned URL and Access challenge before sharing it.
5. Keep the prior approved deployment ID. Use Pages deployment history to roll back to it, then repeat the signed-out and signed-in checks. Do not enable automatic production deployment from main.

Cloudflare's [preview access documentation](https://developers.cloudflare.com/pages/configuration/preview-deployments/) describes the distinction between preview and production protection. The `_headers` file configures caching and basic response headers; it does not authenticate users. Do not treat obscurity, noindex or the alpha build flag as access control.

## Validation

Run `pnpm typecheck` and the tests listed in the validation workflow. Start `pnpm --filter @hexlands/web exec vite preview --host 127.0.0.1 --port 4219` after building alpha. Then run `node scripts/alpha-browser-check.mjs` with `CHROME_PATH` set if required. The check covers local desktop and emulated touch viewport startup, feedback export, hidden studio navigation and refresh. Browser audio policy and slow networks still require explicit testing on tester devices.

Feedback is downloaded locally as JSON. Diagnostic fields are optional. Full saves and screenshots require separate opt-ins. Full saves include hidden hands and decks, so users should share them only with trusted testers. There is no collection endpoint or automatic upload. Browser errors can contain application-provided text; review reports before sharing.
