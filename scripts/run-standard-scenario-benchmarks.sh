#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
output="${1:?Provide an output directory}"
mkdir -p "$output"
for scenario in rivers merchantTrains caravans fishing barbarianAttack tradersTrade; do
  HEX_TRADERS_SCENARIO="$scenario" HEX_BENCH_PROGRESS=1 pnpm exec tsx apps/simulator/src/benchmark.ts tradersBarbarians 100 65000 500 > "$output/$scenario.json"
done
for scenario in newShores fourIslands fogIslands throughDesert forgottenTribe cloth pirate officialWonders newWorld; do
  filename="$scenario"
  if [[ "$scenario" == newWorld ]]; then filename=newWorld-players; fi
  HEX_SEAFARERS_PRESET="$scenario" HEX_BENCH_PROGRESS=1 pnpm exec tsx apps/simulator/src/benchmark.ts seafarers 100 65000 500 > "$output/$filename.json"
done
pnpm exec tsx apps/simulator/src/exploration.ts 100 65000 > "$output/expeditions-invariants.jsonl"
