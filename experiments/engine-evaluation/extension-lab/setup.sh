#!/bin/bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
repo="$(cd "$here/../../.." && pwd)"
cache="${TMPDIR:-/tmp}/hexland-extension-downloads"
mkdir -p "$cache" "$here/addons"
fetch_verified() {
 local url="$1" name="$2" hash="$3"
 if [ ! -f "$cache/$name" ]; then curl -fL --retry 2 "$url" -o "$cache/$name"; fi
 echo "$hash  $cache/$name" | shasum -a 256 -c -
}
fetch_verified https://github.com/TokisanGames/Terrain3D/releases/download/v1.1.0-stable/Terrain3D_v1.1.0-stable.zip terrain.zip 51b78bc758f5759cbc8eaaab14e5cf4e8661717e265fdd760f5abf945f15b243
fetch_verified https://github.com/TokisanGames/Sky3D/releases/download/v2.1.0/Sky3D_v2.1.0.zip sky.zip 3d7d9f989097efab3a2eb3b5d515c4024e86130eeff2c46fe408bbf54586e990
unzip -oq "$cache/terrain.zip" 'addons/terrain_3d/*' -d "$here"
unzip -oq "$cache/sky.zip" 'addons/sky_3d/*' -d "$here"
cd "$repo"
node --import tsx "$here/export-height.ts"
godot="${GODOT_BIN:-$HOME/Applications/Godot-4.8.app/Contents/MacOS/Godot}"
"$godot" --headless --editor --path "$here" --import --quit
