"""Run the isolated native RPG smoke test with a built HexLandLabEditor."""
import os
import pathlib
import subprocess
import tempfile
import time

root = pathlib.Path(__file__).resolve().parents[1]
editor = os.environ.get(
    'UNREAL_EDITOR',
    '/Users/Shared/Epic Games/UE_5.9/Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor',
)
with tempfile.TemporaryDirectory(prefix='hex-rpg-test-') as tmp:
    log = pathlib.Path(tmp) / 'engine.log'
    command = [
        editor, str(root / 'HexLandLab.uproject'), '/Game/Tournament/Island_hybrid_v6',
        '-game', '-windowed', '-ResX=960', '-ResY=540', '-ForceRes', '-nosplash',
        '-NoSound', '-TournamentRPGTest', '-abslog=' + str(log),
    ]
    with open(pathlib.Path(tmp) / 'stdout.log', 'w') as output:
        process = subprocess.Popen(command, stdout=output, stderr=subprocess.STDOUT)
        try:
            for _ in range(60):
                lines = log.read_text(errors='replace').splitlines() if log.exists() else []
                result = next((line for line in lines if 'TOURNAMENT_RPG_TEST' in line), None)
                if result:
                    print(result)
                    if 'PASS' not in result:
                        raise SystemExit(1)
                    break
                if process.poll() is not None:
                    raise SystemExit('Unreal exited before reporting a result')
                time.sleep(1)
            else:
                raise SystemExit('Timed out waiting for the native RPG test')
        finally:
            if process.poll() is None:
                process.terminate()
                process.wait(timeout=15)
