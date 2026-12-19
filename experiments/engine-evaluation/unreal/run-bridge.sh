#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../../.."
pnpm exec esbuild experiments/engine-evaluation/unreal/bridge.ts --bundle --platform=node --format=esm --packages=external --loader:.svg=text --banner:js="import {createRequire} from 'node:module'; const require=createRequire(import.meta.url);" --outfile=experiments/engine-evaluation/.unreal-bridge.mjs
exec node --import tsx experiments/engine-evaluation/.unreal-bridge.mjs
