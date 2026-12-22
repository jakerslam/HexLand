"""Copy the animated deer to the web app with only the three gameplay clips."""
import json
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CLIPS = {"Idle", "Walk", "Gallop"}
JSON_CHUNK = 0x4E4F534A
BIN_CHUNK = 0x004E4942


def trim(source, destination):
    blob = source.read_bytes()
    json_size, json_type = struct.unpack_from("<II", blob, 12)
    assert blob[:4] == b"glTF" and json_type == JSON_CHUNK
    document = json.loads(blob[20:20 + json_size])
    body = blob[28 + json_size:]
    chosen = [animation for animation in document["animations"] if animation["name"] in CLIPS]
    assert {animation["name"] for animation in chosen} == CLIPS
    document["animations"] = chosen

    used = set()
    for mesh in document["meshes"]:
        for primitive in mesh["primitives"]:
            used.update(primitive["attributes"].values())
            used.add(primitive["indices"])
    used.update(skin["inverseBindMatrices"] for skin in document["skins"])
    for animation in chosen:
        for sampler in animation["samplers"]:
            used.update((sampler["input"], sampler["output"]))

    accessors = document["accessors"]
    # GLTFLoader reads only referenced accessors. Keep their original indices
    # and compact the binary data, pointing unused accessors at empty slots.
    views = document["bufferViews"]
    view_ids = sorted({accessors[index]["bufferView"] for index in used})
    mapping = {old: new for new, old in enumerate(view_ids)}
    packed = bytearray()
    new_views = []
    for index in view_ids:
        view = views[index].copy()
        start = view.get("byteOffset", 0)
        view["byteOffset"] = len(packed)
        packed.extend(body[start:start + view["byteLength"]])
        packed.extend(bytes(-len(packed) % 4))
        new_views.append(view)
    for index, accessor in enumerate(accessors):
        if index in used:
            accessor["bufferView"] = mapping[accessor["bufferView"]]
        else:
            accessor.pop("bufferView", None)
            accessor.pop("byteOffset", None)
    document["bufferViews"] = new_views
    document["buffers"][0]["byteLength"] = len(packed)
    metadata = json.dumps(document, separators=(",", ":")).encode()
    metadata += b" " * (-len(metadata) % 4)
    header = struct.pack("<4sII", b"glTF", 2, 28 + len(metadata) + len(packed))
    destination.write_bytes(header + struct.pack("<II", len(metadata), JSON_CHUNK) + metadata
                            + struct.pack("<II", len(packed), BIN_CHUNK) + packed)


if __name__ == "__main__":
    output = ROOT / "apps/web/public/assets/animals/quaternius"
    output.mkdir(parents=True, exist_ok=True)
    for animal in ("deer", "stag"):
        trim(ROOT / f"assets/source/quaternius-animals/{animal}.glb", output / f"{animal}.glb")
