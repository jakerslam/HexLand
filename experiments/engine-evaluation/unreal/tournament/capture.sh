#!/bin/bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
UE="${UNREAL_EDITOR:-/Users/Shared/Epic Games/UE_5.9/Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor}"
for VARIANT in native hybrid; do
  NAME="${VARIANT}_v6"
  LOG="/tmp/hex-tournament-${NAME}.log"
  OUT="$ROOT/Saved/TournamentCapture/$NAME"
  if [[ -e "$OUT" ]]; then echo "Capture already exists: $OUT" >&2; exit 1; fi
  "$UE" "$ROOT/HexLandLab.uproject" "/Game/Tournament/Island_${NAME}" -game -windowed -ResX=960 -ResY=540 -ForceRes -nosplash -NoSound "-abslog=$LOG" "-TournamentCapture=$NAME" >/tmp/hex-tournament-runtime-stdout.log 2>&1 &
  PID=$!
  trap 'kill "$PID" 2>/dev/null || true' EXIT
  for i in $(seq 1 240); do
    if grep -q 'TOURNAMENT_CAPTURE_COMPLETE' "$LOG" 2>/dev/null; then sleep 2; break; fi
    if ! kill -0 "$PID" 2>/dev/null; then break; fi
    sleep 1
  done
  grep -q 'TOURNAMENT_CAPTURE_COMPLETE' "$LOG"
  kill "$PID" 2>/dev/null || true
  wait "$PID" 2>/dev/null || true
  trap - EXIT
  grep 'TOURNAMENT_BASELINE' "$LOG"
done
