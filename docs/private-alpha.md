# Private alpha deployment

## Current status

The private alpha and development builds are deployed to Vercel with Vercel Authentication set to All Deployments. Access requires a Vercel account authorized for the project.

- [Private alpha](https://hexland-private-alpha.vercel.app/) — deployment `dpl_8SzGTES9dtvnXvHpFaQ6jzvgz4d7`
- [Private development](https://hexland-private-development.vercel.app/) — deployment `dpl_CJDfkvKh7ZjAWr8jJ26cfj5hqo8s`
- Both builds use commit `1d55f8a8b663c68608684f639771cd4d3c835689`. These static deployments were uploaded through the Vercel API.
- Signed-out requests to project domains, generated deployment URLs and direct asset URLs returned authentication redirects. [Desktop](visuals/private-alpha-live/desktop.png) and [emulated mobile](visuals/private-alpha-live/mobile.png) alpha startup and feedback checks passed. Development studio navigation was checked in a browser.
- GitHub `private-alpha` requires approval from the repository owner. Project and organization IDs are configured as environment secrets. Automated deployment remains disabled until `VERCEL_TOKEN` is configured in both environments and `HEX_VERCEL_DEPLOY_ENABLED` is set to `true`.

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


## Protected Vercel deployment

The Vercel workflows support two separate projects, one for development and one for private alpha. Each must have **Vercel Authentication → All Deployments** enabled before the first upload. The deployment script verifies this setting and aborts if it cannot verify it. No public deployment is made by these scripts.

Configure GitHub environments `private-development` and `private-alpha` with environment secrets `VERCEL_TOKEN`, `VERCEL_PROJECT_ID` and `VERCEL_ORG_ID`. Use the corresponding project ID in each environment. Configure required reviewers on `private-alpha` and restrict deployment branches in repository settings. Enable the repository variable `HEX_VERCEL_DEPLOY_ENABLED=true` only after both projects are protected and the secrets are set.

Successful validation of a main push deploys the development build. Dispatch **Prepare private alpha artifact** on the approved revision to build and deploy alpha after environment approval. The artifact is retained for 30 days. Both builds display their commit SHA. Studio navigation is available in development builds. Roll back using the previous deployment in the appropriate Vercel project’s deployment history, then verify authentication on its hostname and a direct asset URL. Keep an approved SHA for reproducible rebuilds.

Vercel Authentication requires each tester to have access to the project. Verify signed-out access to both project domains and generated deployment URLs before inviting testers. No analytics or feedback uploads are configured.
