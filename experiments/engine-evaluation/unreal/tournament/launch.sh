#!/bin/bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
UE="${UNREAL_EDITOR:-/Users/Shared/Epic Games/UE_5.9/Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor}"
VARIANT="${1:-hybrid}"
case "$VARIANT" in
  native|hybrid) MAP="Island_${VARIANT}_v6" ;;
  woodland) MAP="Island_hybrid_woodland_v6" ;;
  *) echo "Usage: $0 [native|hybrid|woodland]" >&2; exit 2 ;;
esac
exec "$UE" "$ROOT/HexLandLab.uproject" "/Game/Tournament/$MAP" -game -windowed -ResX=1280 -ResY=720 -ForceRes -nosplash
