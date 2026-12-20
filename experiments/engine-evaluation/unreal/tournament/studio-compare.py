"""Validate locked native captures and print comparable frame timings."""
import argparse
import hashlib
import json
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('before', type=Path, help='Capture prefix')
parser.add_argument('after', type=Path, help='Capture prefix')
args = parser.parse_args()
records = []
for prefix in (args.before, args.after):
    data = json.loads(prefix.with_suffix('.json').read_text())
    digest = hashlib.sha256(prefix.with_suffix('.png').read_bytes()).hexdigest()
    if digest != data['imageSha256']:
        raise SystemExit('Image hash mismatch: ' + str(prefix))
    records.append(data)

for key in ('cameraPositionCm', 'cameraPitchYawRoll', 'horizontalFov', 'projection',
            'viewport', 'rendererCvars', 'engineVersion', 'platform', 'architecture'):
    if records[0].get(key) != records[1].get(key):
        raise SystemExit('Capture settings differ: ' + key)

for prefix, data in zip((args.before, args.after), records):
    print(f"{prefix.name}: {data['samples']} frames, "
          f"p50 {data['p50Ms']:.2f} ms, p95 {data['p95Ms']:.2f} ms, "
          f"p99 {data['p99Ms']:.2f} ms, "
          f"{data['processPhysicalBytes'] / 1024**3:.2f} GiB")
