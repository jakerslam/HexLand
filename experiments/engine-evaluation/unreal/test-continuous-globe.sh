#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../../.."
EDITOR="${HEX_UNREAL_EDITOR:-/Users/Shared/Epic Games/UE_5.9/Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor}"
"$EDITOR" "$PWD/experiments/engine-evaluation/unreal/HexLandLab.uproject" '/Engine/Maps/Entry?game=/Script/HexLandLab.HexLandDemoMode' \
  -game -windowed -ResX=1000 -ResY=700 -ForceRes -nosplash -NoSound \
  -HexLandRuntime -HexSphere -HexContinuousGlobe -HexGlobeTransitionTest -HexMode=classic -HexScenario=standard -HexSeed=123 \
  -AbsLog=/tmp/hex-continuous-globe.log \
  -DisablePlugins=PythonScriptPlugin,EditorScriptingUtilities,ModelContextProtocol,ToolsetRegistry,EditorToolset,BlueprintToolsets,AutomationTestToolset,PCGToolset,PerfToolset >/tmp/hex-continuous-globe-stdout.log 2>&1
grep 'HEX_GLOBE_TEST complete' /tmp/hex-continuous-globe.log
