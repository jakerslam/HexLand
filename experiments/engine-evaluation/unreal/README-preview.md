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

## Editor simulation bridge

Run `bash experiments/engine-evaluation/unreal/run-bridge.sh` locally. It listens only on 127.0.0.1:47933. Run `node experiments/engine-evaluation/unreal/smoke.mjs` in another terminal to verify an authoritative upgrade, rejection and unchanged state on rejection.

In the Unreal Python console, execute the absolute path to `Content/Python/simulation_preview.py` with `exec(open(path).read())`. Call `start()`, inspect `actions()`, then pass a returned command to `submit(command)`. The helper reconciles labeled structure and road actors from server responses. Use a disposable level with the imported preview meshes; the static showcase contains additional actors and is not itself synchronized. The road uses a basic cube pending an authored road mesh. The helper is editor-only and has not been exercised in a rendered editor session.

The Node bridge smoke test passed on seed 42851. It verified a legal upgrade, an invalid command returning 400 and an unchanged snapshot after rejection. Full editor interaction remains unverified.

## Toolchain and limits

Epic recommends Xcode 26.1.1 for UE 5.9, with Xcode 16 minimum for non-Mac-App-Store builds. Apple lists Xcode 26 as compatible with macOS Tahoe 26.x. The machine reported macOS 26.5.1 and only Command Line Tools. Unreal loaded MetalRHI but refused native launch with “Xcode Not Found”. The Data volume had less than 2 GiB free during activation, insufficient for Xcode installation and extraction. No unrelated user data was removed.

After freeing space, obtain Xcode 26.1.1 from Apple Developer Downloads or a compatible Xcode 26 release from the Mac App Store. Complete Apple sign-in and license acceptance if prompted. Select the installed developer directory with `sudo xcode-select --switch /Applications/Xcode.app/Contents/Developer`, run `xcodebuild -runFirstLaunch`, and check `xcodebuild -version`, `xcrun --find metal` and `xcrun --sdk macosx --show-sdk-path`. Then launch the preview as above. Native rendering, camera interaction, shader compilation and performance remain blocked until then.

Sources: [Epic UE 5.9 release notes](https://dev.epicgames.com/documentation/unreal-engine/unreal-engine-5-9-release-notes), [Apple Xcode requirements](https://developer.apple.com/xcode/system-requirements), [Apple developer downloads](https://developer.apple.com/download/).
