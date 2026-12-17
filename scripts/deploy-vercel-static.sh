#!/usr/bin/env bash
set -euo pipefail
node scripts/check-vercel-protection.mjs
node scripts/prepare-vercel-static.mjs
npx --yes vercel@69.4.0 deploy --prebuilt --prod --yes --token "$VERCEL_TOKEN"
