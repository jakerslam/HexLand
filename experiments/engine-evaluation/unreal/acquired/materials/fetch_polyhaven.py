"""Download and verify pinned CC0 Poly Haven PBR maps for the Unreal study."""
import hashlib
import json
from pathlib import Path
import urllib.request

ROOT = Path(__file__).resolve().parent
ASSETS = ['grass_ground', 'grass_path_2', 'rock_face', 'plastered_stone_wall', 'roof_tiles']
MAPS = {'Diffuse': 'BaseColor', 'nor_dx': 'Normal', 'Rough': 'Roughness',
        'AO': 'AO', 'Displacement': 'Height'}
HEADERS = {'User-Agent': 'HexLandAssetLab/1.0 (https://github.com/jakerslam/HexLand)'}

def request(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=90)

def main():
    manifest = []
    assets = json.load(request('https://api.polyhaven.com/assets?t=textures'))
    for name in ASSETS:
        files = json.load(request('https://api.polyhaven.com/files/' + name))
        meta = assets[name]
        record = {'id': name, 'source': 'https://polyhaven.com/a/' + name,
                  'license': 'CC0-1.0', 'authors': meta.get('authors', {}),
                  'resolution': '1k', 'maps': {}}
        folder = ROOT / 'polyhaven' / name
        folder.mkdir(parents=True, exist_ok=True)
        for key, label in MAPS.items():
            item = files.get(key, {}).get('1k', {}).get('jpg')
            if not item:
                continue
            filename = label + '.jpg'
            path = folder / filename
            if not path.exists() or hashlib.md5(path.read_bytes()).hexdigest() != item['md5']:
                data = request(item['url']).read()
                if hashlib.md5(data).hexdigest() != item['md5']:
                    raise RuntimeError('Checksum mismatch: ' + name + '/' + key)
                path.write_bytes(data)
            record['maps'][label] = {'file': str(path.relative_to(ROOT)),
                                     'url': item['url'], 'md5': item['md5'],
                                     'bytes': path.stat().st_size}
        manifest.append(record)
        print(name, len(record['maps']), 'maps', flush=True)
    (ROOT / 'polyhaven-manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')

if __name__ == '__main__':
    main()
