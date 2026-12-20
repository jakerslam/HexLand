"""Record a native ground camera move or a diagnostic character walk."""
import argparse
import os
from pathlib import Path
import subprocess
import time
import uuid

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--map', required=True)
parser.add_argument('--walk', action='store_true', help='Use the legacy character walk instead of the locked camera glide')
parser.add_argument('--output', required=True, type=Path)
parser.add_argument('--editor', default=os.environ.get('UNREAL_EDITOR',
    '/Users/Shared/Epic Games/UE_5.9/Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor'))
args = parser.parse_args()
if not args.map.replace('_', '').isalnum():
    raise SystemExit('Expected a tournament map name')
output = args.output.resolve()
if output.exists():
    raise SystemExit('Output already exists')
output.parent.mkdir(parents=True, exist_ok=True)
label = 'studio_' + uuid.uuid4().hex
folder = root / 'Saved/TournamentCapture' / label
log = root / 'Saved/TournamentCapture' / (label + '.log')
log.parent.mkdir(parents=True, exist_ok=True)
cmd = [args.editor, str(root / 'HexLandLab.uproject'), '/Game/Tournament/' + args.map,
       '-game', '-windowed', '-ResX=960', '-ResY=540', '-ForceRes', '-nosplash',
       '-NoSound', ('-TournamentCapture=' if args.walk else '-TournamentStudioMovie=') + label,
       '-abslog=' + str(log)]
with log.with_suffix('.stdout').open('w') as stdout:
    process = subprocess.Popen(cmd, stdout=stdout, stderr=subprocess.STDOUT)
    try:
        deadline = time.monotonic() + 240
        while time.monotonic() < deadline:
            if log.exists() and ('TOURNAMENT_CAPTURE_COMPLETE' if args.walk else 'TOURNAMENT_STUDIO_MOVIE_COMPLETE') in log.read_text(errors='replace'):
                time.sleep(2)
                break
            if process.poll() is not None:
                raise RuntimeError('Unreal exited early, see ' + str(log))
            time.sleep(1)
        else:
            raise TimeoutError('Capture timed out, see ' + str(log))
    finally:
        if process.poll() is None:
            process.terminate()
            process.wait(timeout=20)
subprocess.run(['swift', str(root / 'tournament/encode-motion.swift'), str(folder), str(output)], check=True)
print(output)
