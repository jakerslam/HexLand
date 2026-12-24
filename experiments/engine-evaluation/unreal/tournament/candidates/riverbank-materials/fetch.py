"""Fetch only the pinned CC0 material maps. Do not overwrite differing files."""
import hashlib
import json
from pathlib import Path
import sys
import urllib.request

base = Path(__file__).resolve().parent
out = Path(sys.argv[1]).resolve()

for manifest in sorted(base.glob('*_*.json')):
    data = json.loads(manifest.read_text())
    folder = out / data['id']
    folder.mkdir(parents=True, exist_ok=True)
    for channel, entry in data['maps'].items():
        path = folder / entry['file']
        if path.exists():
            raw = path.read_bytes()
        else:
            request = urllib.request.Request(entry['url'], headers={'User-Agent':'HexLand AutoDev riverbank-materials'})
            with urllib.request.urlopen(request, timeout=45) as response:
                raw = response.read()
        assert len(raw) == entry['size'] and hashlib.md5(raw).hexdigest() == entry['md5'] and hashlib.sha256(raw).hexdigest() == entry['sha256'], (data['id'], channel)
        if not path.exists():
            path.write_bytes(raw)
    print(data['id'], 'verified', len(data['maps']), 'maps')
