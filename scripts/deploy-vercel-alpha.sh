#!/usr/bin/env bash
set -euo pipefail
: "${VERCEL_TOKEN:?Missing Vercel token}" "${VERCEL_PROJECT_ID:?Missing project ID}" "${VERCEL_ORG_ID:?Missing organization ID}"
# A new, invitation-only project is required before removing Vercel SSO.
[[ "${HEX_AUTH_DEPLOY_ENABLED:-}" == "true" ]] || { echo "Production activation has not been approved"; exit 1; }
[[ "${HEX_AUTH_PROJECT_ISOLATED:-}" == "true" ]] || { echo "Confirm the target has no historical unprotected deployments"; exit 1; }
node scripts/check-vercel-alpha-config.mjs production
node scripts/prepare-vercel-alpha.mjs
npx --yes vercel@69.4.0 deploy --prebuilt --prod --yes --token "$VERCEL_TOKEN"
