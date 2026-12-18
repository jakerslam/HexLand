# Private alpha invitation access

## Status and boundaries

The invitation gateway is implemented and locally tested. Hosted invitation access requires a configured Redis REST store and an approved Vercel deployment. Existing development and legacy alpha projects retain Vercel Authentication on All Deployments. The legacy alpha URL still requires a Vercel account.

Use a **new, isolated Vercel project** for invitation-only production. Never turn off SSO on the legacy project because its historical deployments contain ungated files. In the new project, deploy only gateway-protected output, including previews and rollbacks. Keep SSO enabled during staging validation. Disabling project-wide SSO is an explicit owner action after verification of every surface.

## Architecture

The Vercel Build Output API routes every request through one edge middleware before filesystem handling. The gateway serves a self-contained invitation page and checks Redis for invitation redemption and document navigation. A short-lived, HMAC-signed, host-only cookie authorizes static requests without a Redis call per texture. An opaque session cookie is stored only as a SHA-256 hash in Redis. Both cookies are Secure, HttpOnly, SameSite=Lax and use the __Host- prefix. The browser refreshes the asset grant every minute outside the render loop. Sessions last 30 days by default.

Invitation codes are random 192-bit values stored as hashes. Redis Lua scripts atomically enforce expiry, revocation and redemption limits across instances. Failed and successful attempts share per-address and global rate limits. Session checks also check the invitation, so revoking an invitation revokes its sessions at the next check. Sign-out deletes the session. Static grants expire within two minutes of issue, including after revocation. Already downloaded files cannot be recalled. This is private testing access, not permanent player identity or DRM. IP limits can affect users sharing a network. Redis outages fail closed for new authorizations and document requests.

Local game saves remain in browser storage. Expiring access does not delete saves. No account, cloud save, identity profile, or server-side feedback collection is introduced. Feedback is exported locally. Future player identity and multiplayer authorization should be separate services.

## Configuration

Set these server-only variables in the Vercel project environment and the administrator's secure shell. Never put them in VITE variables or commit them.

| Variable | Purpose |
| --- | --- |
| HEX_AUTH_NAMESPACE | Unique lowercase environment namespace, 1–40 letters, digits or hyphens |
| HEX_SESSION_SECRET | 32 random bytes encoded as 64 hexadecimal characters |
| HEX_REDIS_REST_URL | HTTPS Redis REST endpoint supporting EVAL |
| HEX_REDIS_REST_TOKEN | Server-only read/write token |
| HEX_SESSION_DAYS | Optional integer from 1 to 90, default 30 |
| HEX_BRAND_NAME, HEX_BRAND_TAGLINE | Optional invitation page branding |

Use separate namespaces and secrets for staging and production. Keep configuration stable across routine deployments. Changing the namespace invalidates sessions and invitations for that environment. The Redis service must support the commands and Lua used in auth/redis.mjs. Provisioning a new service or paid plan requires owner authorization. See [Redis REST](https://upstash.com/docs/redis/features/restapi) and [Vercel environment variables](https://vercel.com/docs/environment-variables).

## Invitation administration

Run from a trusted terminal with the server-only variables securely injected. Creation prints the code once. Do not run it in CI or capture its output in shared logs. Share the code privately with the tester.

```sh
node scripts/alpha-invites.mjs create
node scripts/alpha-invites.mjs create --uses 1 --expires <ISO-8601-date>
node scripts/alpha-invites.mjs list
node scripts/alpha-invites.mjs revoke --id <invitation-id>
node scripts/alpha-invites.mjs sessions
node scripts/alpha-invites.mjs revoke-session --id <session-id>
```

The first command creates a reusable shared code. A limited-use invitation counts successful redemptions, including a new browser session. Rotate a shared code by creating its replacement and revoking the old ID. Session IDs shown by the administrative command are hashes. Revoked invitations cannot be restored. Expired session index entries are cleaned up when sessions are listed. Invitation links are deliberately omitted to keep reusable codes out of URLs and logs.

## Build and deploy

```sh
HEX_INVITE_AUTH=1 pnpm --filter @hexlands/web run build:alpha
node scripts/prepare-vercel-alpha.mjs
```

The output in .vercel/output contains static files and the edge gateway. A plain upload of apps/web/dist has no server protection and must never be published. Development builds retain studios and use the existing SSO-protected development workflow.

The manually dispatched alpha-artifact workflow validates and builds the protected output. Configure required reviewers on the GitHub private-alpha environment. Configure VERCEL_TOKEN, VERCEL_PROJECT_ID and VERCEL_ORG_ID as environment secrets. Protected staging deployment additionally requires HEX_VERCEL_DEPLOY_ENABLED=true in the repository variables. Its script verifies SSO covers all deployments and checks the target's preview environment variable names before upload.

1. Create an isolated project with Vercel Authentication set to All Deployments. Configure its preview and production server variables in the appropriate environments.
2. Dispatch protected-staging after review. Test signed-out access under SSO, valid and invalid redemption, refresh, revocation, and direct asset requests. Verify the actual middleware and generated deployment URLs.
3. Before switching the isolated project to invitation-only access, ensure every deployment in that project contains the gateway. Verify production configuration and test a protected production deployment with SSO still enabled. The production workflow requires HEX_AUTH_DEPLOY_ENABLED=true and HEX_AUTH_PROJECT_ISOLATED=true as explicit owner attestations. The latter is not an automated historical deployment audit.
4. Only after verifying the replacement, remove SSO on the isolated project and test the primary domain, generated URLs, preview URLs, direct assets and endpoints in a signed-out browser. Confirm invited desktop and mobile players can start and reload a game. Keep SSO on development and the legacy alpha project.
5. Roll back only to a verified gateway-protected deployment in the isolated project. If none is available, re-enable SSO before rollback. Never roll back to a static-only build.

Routine development pushes use the existing SSO-protected development workflow. Alpha deployments require manual dispatch and environment approval. Platform configuration changes apply separately from Git commits. See [Build Output API](https://vercel.com/docs/build-output-api).

## Validation

Run `node --test auth/gateway.test.mjs` with HEX_TEST_REDIS_SERVER and HEX_TEST_REDIS_CLI pointing to local Redis executables. CI runs these tests against Redis, including concurrent redemption. Run `pnpm typecheck` and the repository test suite. The local browser harness `scripts/check-alpha-invite-browser.mjs` exercises desktop and emulated mobile with real Redis and local HTTPS. [Local screenshots](visuals/alpha-invitations/) provide visual evidence. Hosted verification remains a separate required step.

Known limitations include the short revocation window for static assets, dependence on a shared Redis service, no invitation links, and no physical-device validation. A downloaded client can be retained by an authorized tester. This system protects access to hosted resources and cannot prevent redistribution.
