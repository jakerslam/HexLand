#!/usr/bin/env bash
set -euo pipefail
: "${VERCEL_TOKEN:?Missing Vercel token}" "${VERCEL_PROJECT_ID:?Missing project ID}" "${VERCEL_ORG_ID:?Missing organization ID}"
node scripts/check-vercel-protection.mjs
node scripts/check-vercel-alpha-config.mjs preview
node scripts/prepare-vercel-alpha.mjs
npx --yes vercel@69.4.0 deploy --prebuilt --yes --token "$VERCEL_TOKEN"
