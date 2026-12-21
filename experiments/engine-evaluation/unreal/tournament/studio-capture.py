"""Capture a locked village view and 15 seconds of native frame timings."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import platform
import shutil
import subprocess
import time
import uuid

root = Path(__file__).resolve().parents[1]
repo = root.parents[2]
parser = argparse.ArgumentParser()
parser.add_argument('--use-capture-runner', action='store_true', help='Use the adapted Broken Sky bounded runner')
parser.add_argument('--map', default='Island_hybrid_v6')
parser.add_argument('--output', required=True, type=Path, help='PNG destination without extension')
parser.add_argument('--camera', help='Optional position,target in centimeters: px,py,pz,tx,ty,tz')
parser.add_argument('--editor', default=os.environ.get('UNREAL_EDITOR',
    '/Users/Shared/Epic Games/UE_5.9/Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor'))
args = parser.parse_args()
out = args.output.resolve()
out.parent.mkdir(parents=True, exist_ok=True)
if out.with_suffix('.png').exists() or out.with_suffix('.json').exists():
    raise SystemExit('Output exists. Choose a new capture name.')
if not args.map.replace('_', '').isalnum():
    raise SystemExit('Expected a tournament map name')
label = 'capture_' + uuid.uuid4().hex
capture = root / 'Saved/StudioCapture' / label
log = root / 'Saved/StudioCapture' / (label + '.log')
log.parent.mkdir(parents=True, exist_ok=True)
cmd = [args.editor, str(root / 'HexLandLab.uproject'), '/Game/Tournament/' + args.map,
       '-game', '-windowed', '-ResX=1280', '-ResY=800', '-ForceRes', '-nosplash',
       '-NoSound', '-ExecCmds=t.MaxFPS 60', '-TournamentStudioCapture=' + label,
       '-abslog=' + str(log)]
if args.camera:
    values = args.camera.split(',')
    if len(values) != 6 or not all(v.strip().replace('.', '', 1).replace('-', '', 1).isdigit() for v in values):
        raise SystemExit('--camera requires six comma-separated numeric values')
    cmd.insert(-1, '-TournamentStudioCamera=' + ','.join(v.strip() for v in values))
start = time.monotonic()
start_wall = time.time()
def capture_default():
    with open(log.with_suffix('.stdout'), 'w') as stdout:
        process = subprocess.Popen(cmd, stdout=stdout, stderr=subprocess.STDOUT)
        try:
            for _ in range(150):
                if capture.with_suffix('.json').exists() and capture.with_suffix('.png').exists():
                    break
                if process.poll() is not None:
                    raise RuntimeError('Unreal exited before capture: ' + str(log))
                time.sleep(1)
            else:
                raise TimeoutError('No completed capture: ' + str(log))
            elapsed = time.monotonic() - start
            data = json.loads(capture.with_suffix('.json').read_text())
            shutil.copy2(capture.with_suffix('.png'), out.with_suffix('.png'))
        finally:
            if process.poll() is None:
                process.terminate()
                process.wait(timeout=20)
    return elapsed, data

if args.use_capture_runner:
    import sys
    sys.path.insert(0, str(root / 'tools'))
    from native_capture_runner import run
    run(cmd, capture.with_suffix('.json'), log.with_suffix('.stdout'), 180)
    elapsed = time.monotonic() - start
    data = json.loads(capture.with_suffix('.json').read_text())
    shutil.copy2(capture.with_suffix('.png'), out.with_suffix('.png'))
else:
    elapsed, data = capture_default()

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def git(*parts):
    return subprocess.check_output(['git', *parts], cwd=repo, text=True).strip()

map_file = root / 'Content/Tournament' / (args.map + '.umap')
data.update({
    'schema': 'hexland-studio-capture-v1',
    'map': args.map,
    'mapSha256': sha(map_file),
    'imageSha256': sha(out.with_suffix('.png')),
    'commit': git('rev-parse', 'HEAD'),
    'workingTreeStatus': git('status', '--porcelain').splitlines(),
    'platform': platform.platform(),
    'architecture': platform.machine(),
    'launchToCompletedCaptureSeconds': round(elapsed, 3),
    'launchToScreenshotSeconds': round(capture.with_suffix('.png').stat().st_mtime - start_wall, 3),
    'environment': 'authored daytime island',
})
# The engine command line can contain local user paths.
data['commandLine'] = data.get('commandLine', '').replace(str(repo), '<repo>')
out.with_suffix('.json').write_text(json.dumps(data, indent=2) + '\n')
print(out.with_suffix('.png'), out.with_suffix('.json'))
