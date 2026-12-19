#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../../.."
pnpm exec esbuild experiments/engine-evaluation/planet-studio/main.ts --bundle --format=esm --loader:.svg=dataurl --outfile=experiments/engine-evaluation/planet-studio/bundle.js
exec python3 -m http.server 4192 --bind 127.0.0.1 --directory experiments/engine-evaluation/planet-studio
