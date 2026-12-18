#!/usr/bin/env bash
set -euo pipefail
# A new, invitation-only project is required before removing Vercel SSO.
[[ "${HEX_AUTH_DEPLOY_ENABLED:-}" == "true" ]] || { echo "Production activation requires HEX_AUTH_DEPLOY_ENABLED=true"; exit 1; }
[[ "${HEX_AUTH_PROJECT_ISOLATED:-}" == "true" ]] || { echo "Confirm isolation with HEX_AUTH_PROJECT_ISOLATED=true"; exit 1; }
: "${VERCEL_TOKEN:?Missing Vercel token}" "${VERCEL_PROJECT_ID:?Missing project ID}" "${VERCEL_ORG_ID:?Missing organization ID}"
node scripts/check-vercel-alpha-config.mjs production
node scripts/prepare-vercel-alpha.mjs
npx --yes vercel@69.4.0 deploy --prebuilt --prod --yes --token "$VERCEL_TOKEN"
