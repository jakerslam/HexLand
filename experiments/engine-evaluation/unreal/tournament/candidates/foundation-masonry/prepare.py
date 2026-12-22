"""Reconstruct pinned source maps in a fresh output directory; never overwrite."""
import argparse
import hashlib
import json
from pathlib import Path
import urllib.request

ROOT = Path(__file__).resolve().parent
IDS = ("stone_wall_05", "rock_wall_06")
UA = "HexLandAssetLab/1.0 (https://github.com/jakerslam/HexLand)"

def prepare(output, source=None):
    output = Path(output)
    if output.exists():
        raise FileExistsError(output)
    # Verify all files before making any output. The materials are small (8 MiB).
    verified = []
    for asset_id in IDS:
        manifest_path = ROOT / asset_id / "manifest.json"
        manifest = json.loads(manifest_path.read_text())
        assert manifest["id"] == asset_id
        for entry in manifest["maps"].values():
            if source:
                data = (Path(source) / asset_id / entry["file"]).read_bytes()
            else:
                req = urllib.request.Request(entry["url"], headers={"User-Agent": UA})
                with urllib.request.urlopen(req, timeout=60) as response:
                    data = response.read(entry["bytes"] + 1)
            if len(data) != entry["bytes"] or hashlib.sha256(data).hexdigest() != entry["sha256"]:
                raise ValueError(f"Checksum mismatch: {asset_id}/{entry['file']}")
            verified.append((asset_id, entry["file"], data))
        verified.append((asset_id, "manifest.json", manifest_path.read_bytes()))
    output.mkdir(parents=True, exist_ok=False)
    for asset_id, name, data in verified:
        folder = output / asset_id
        folder.mkdir(exist_ok=True)
        (folder / name).write_bytes(data)
    print(f"Verified {len(verified)-len(IDS)} source maps at {output}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--source", type=Path, help="use a local copy of the pinned maps")
    args = parser.parse_args()
    prepare(args.output, args.source)
