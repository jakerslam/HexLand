#!/usr/bin/env python3
"""Extract the exact licensed woodland import candidates, without touching Content/."""
import argparse
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile

ARCHIVE_SHA256 = "298f6732b872e4cf7b30e6e7abf9641c7f6dc6b326df37ac089533ed7e3d58c9"
MODELS = ("CommonTree_1", "CommonTree_3", "Fern_1")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("output", type=Path, help="new destination directory")
    args = parser.parse_args()
    with args.archive.open("rb") as source:
        if hashlib.file_digest(source, "sha256").hexdigest() != ARCHIVE_SHA256:
            parser.exit(1, "Archive hash does not match the reviewed Standard release.\n")
        source.seek(0)
        with ZipFile(source) as archive:
            payload = {"UPSTREAM-LICENSE.txt": archive.read("License_Standard.txt")}
            for model in MODELS:
                name = model + ".gltf"
                payload[name] = archive.read("glTF/" + name)
                spec = json.loads(payload[name])
                for asset in spec["buffers"] + spec["images"]:
                    uri = asset["uri"]
                    if Path(uri).name != uri or Path(uri).suffix not in {".bin", ".png"}:
                        raise ValueError(f"Unexpected dependency: {uri}")
                    if uri not in payload:
                        payload[uri] = archive.read("glTF/" + uri)
    args.output.mkdir(parents=True, exist_ok=False)
    for name, data in sorted(payload.items()):
        (args.output / name).write_bytes(data)
    print(f"Prepared {len(payload)} files for {len(MODELS)} models in {args.output}")


if __name__ == "__main__":
    main()
