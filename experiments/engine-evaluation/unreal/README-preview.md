# Unreal preview

The Unreal 5.9 editor successfully imported the combined HexLand meshes and saved a generated preview level using its Python commandlet on an Apple M3 Pro. The generated Unreal assets and FBX intermediates are excluded from Git.

## Rebuild

From the repository root, run Blender with `experiments/engine-evaluation/blender_prepare.py`, then `experiments/engine-evaluation/unreal/prepare_combined.py`. Set `UE` to the UnrealEditor executable and `LAB` to the absolute path of `experiments/engine-evaluation/unreal`. Run

```sh
"$UE" "$LAB/HexLandLab.uproject" -run=pythonscript -script="$LAB/Content/Python/create_preview.py" -unattended -nop4 -stdout
"$UE" "$LAB/HexLandLab.uproject" -run=pythonscript -script="$LAB/Content/Python/finalize_preview.py" -unattended -nop4 -stdout
"$UE" "$LAB/HexLandLab.uproject" /Game/Generated/HexLandPreview -game
```

On macOS, native Metal rendering requires full Xcode, its license acceptance and initial component setup. The installed Command Line Tools alone were insufficient in the tested environment. The editor commandlet succeeded, but native rendering, visual quality, interactive play and GPU performance remain unverified until Xcode is configured. No hardware performance comparison is claimed.
