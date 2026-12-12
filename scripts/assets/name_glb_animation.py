#!/usr/bin/env python3
"""Give exported windmill GLB clips a stable, semantic name."""

from __future__ import annotations

import argparse
import json
import struct
from pathlib import Path

JSON_CHUNK = 0x4E4F534A


def rename_animation(path: Path, name: str) -> None:
    data = path.read_bytes()
    if data[:4] != b"glTF":
        raise ValueError(f"{path} is not a GLB file")
    version, declared_length = struct.unpack_from("<II", data, 4)
    if version != 2 or declared_length != len(data):
        raise ValueError(f"{path} has an invalid GLB 2 header")

    chunks: list[tuple[int, bytes]] = []
    offset = 12
    renamed = False
    while offset < len(data):
        chunk_length, chunk_type = struct.unpack_from("<II", data, offset)
        start = offset + 8
        payload = data[start : start + chunk_length]
        if chunk_type == JSON_CHUNK:
            document = json.loads(payload.decode("utf-8").rstrip(" \t\r\n\0"))
            animations = document.get("animations", [])
            if not animations:
                raise ValueError(f"{path} has no animation clips")
            animations[0]["name"] = name
            payload = json.dumps(document, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
            payload += b" " * ((-len(payload)) % 4)
            renamed = True
        chunks.append((chunk_type, payload))
        offset = start + chunk_length

    if not renamed:
        raise ValueError(f"{path} has no JSON chunk")
    output = bytearray(b"glTF")
    output.extend(struct.pack("<II", 2, 0))
    for chunk_type, payload in chunks:
        output.extend(struct.pack("<II", len(payload), chunk_type))
        output.extend(payload)
    struct.pack_into("<I", output, 8, len(output))
    path.write_bytes(output)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("files", nargs="+", type=Path)
    parser.add_argument("--name", default="Windmill_Rotation_12s")
    args = parser.parse_args()
    for path in args.files:
        rename_animation(path, args.name)
        print(f"Renamed first animation in {path} to {args.name}")


if __name__ == "__main__":
    main()
