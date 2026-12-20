"""Check source and Blender-prepared GLBs for material round-trip regressions.

Run from the repository root. This checks GLB metadata, not Unreal shader output.
Prepared files are generated locally by the migration scripts.
"""
from collections import Counter
import json
from pathlib import Path
import struct

ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parents[2]


def read_glb_json(path):
    with path.open('rb') as f:
        header = f.read(20)
        magic, version, _, length, kind = struct.unpack('<4sIIII', header)
        if magic != b'glTF' or version != 2 or kind != 0x4e4f534a:
            raise ValueError(f'Invalid GLB: {path}')
        return json.loads(f.read(length))


def material_signature(material):
    pbr = material.get('pbrMetallicRoughness', {})
    # Preserve linear factors and texture roles independently of importer order.
    rounded = lambda values: tuple(round(float(v), 4) for v in values)
    return (
        material.get('name', ''),
        rounded(pbr.get('baseColorFactor', [1, 1, 1, 1])),
        round(pbr.get('metallicFactor', 1), 4),
        round(pbr.get('roughnessFactor', 1), 4),
        material.get('alphaMode', 'OPAQUE'),
        round(material.get('alphaCutoff', .5), 4),
        material.get('doubleSided', False),
        tuple(key in owner for owner, key in [
            (pbr, 'baseColorTexture'), (pbr, 'metallicRoughnessTexture'),
            (material, 'normalTexture'), (material, 'occlusionTexture'),
            (material, 'emissiveTexture'),
        ]),
        rounded(material.get('emissiveFactor', [0, 0, 0])),
    )


def signatures(document):
    return Counter(material_signature(m) for m in document.get('materials', []))


def main():
    entries = json.loads((ROOT / 'migration/registry.json').read_text())['assets']
    checked, missing, discrepancies = 0, [], []
    for entry in entries:
        prepared = ROOT / 'generated-fbx/migration' / (entry['id'].replace('/', '__') + '.glb')
        if not prepared.exists():
            missing.append(entry['id'])
            continue
        source = REPO / 'apps/web/public' / entry['source']
        checked += 1
        a, b = signatures(read_glb_json(source)), signatures(read_glb_json(prepared))
        if a != b:
            discrepancies.append(entry['id'])
    print(json.dumps(dict(checked=checked, unprepared=missing, discrepancies=discrepancies), indent=2))
    return bool(discrepancies)


if __name__ == '__main__':
    raise SystemExit(main())
