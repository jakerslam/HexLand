#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
root="$PWD/experiments/engine-evaluation"
godot="${GODOT_BIN:-$HOME/Applications/Godot-4.8.app/Contents/MacOS/Godot}"
if [ ! -x "$godot" ]; then echo "Set GODOT_BIN to the Godot 4.8 executable." >&2; exit 1; fi
node "$root/prepare-godot.mjs"
"$godot" --headless --editor --path "$root/godot" --import --quit
bridge_pid=""
cleanup() { if [ -n "$bridge_pid" ]; then kill "$bridge_pid" 2>/dev/null || true; fi; }
trap cleanup EXIT INT TERM
if ! curl -fsS http://127.0.0.1:47932/health >/dev/null 2>&1; then
  "$root/build-bridge.sh"
  node --import tsx "$root/.godot-bridge.mjs" &
  bridge_pid=$!
  for _ in {1..100}; do
    if curl -fsS http://127.0.0.1:47932/health >/dev/null 2>&1; then break; fi
    if ! kill -0 "$bridge_pid" 2>/dev/null; then echo "Bridge failed to start." >&2; exit 1; fi
    sleep 0.1
  done
  curl -fsS http://127.0.0.1:47932/health >/dev/null
fi
if [ "${1:-}" = "--web" ]; then
  echo "Web demo at http://127.0.0.1:47932/ (Ctrl-C to stop)"
  if [ -n "$bridge_pid" ]; then wait "$bridge_pid"; else while true; do sleep 3600; done; fi
else
  "$godot" --path "$root/godot" "$@"
fi
