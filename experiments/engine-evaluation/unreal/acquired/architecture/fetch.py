"""Fetch pinned Kenney Castle Kit FBX models from the documented mirror."""
import hashlib, json, pathlib, urllib.request, urllib.parse
ROOT = pathlib.Path(__file__).resolve().parent
REPO = 'GeorgeQLe/assets-3d-medieval'
def get(url):
    return urllib.request.urlopen(url, timeout=45).read()
commit = 'ce28cabc1229b4c0a9ac24a6d2e7704c70fc486a'
names = ['bridge-draw','bridge-straight','gate','door','wall','wall-half-modular','wall-corner','wall-doorway','wall-narrow-gate','tower-square-base','tower-square-mid-windows','tower-square-top-roof','tower-hexagon-base','tower-hexagon-mid','tower-hexagon-top','tower-hexagon-roof','tower-square','flag-banner-long','stairs-stone']
(ROOT/'fbx').mkdir(exist_ok=True)
records = []
for name in names:
    path = f'assets/kenney/castle-kit/Models/FBX format/{name}.fbx'
    url = f'https://raw.githubusercontent.com/{REPO}/{commit}/' + urllib.parse.quote(path)
    data = get(url)
    if not data.startswith(b'Kaydara FBX Binary'):
        raise ValueError(f'Unexpected FBX {name}')
    (ROOT/'fbx'/f'{name}.fbx').write_bytes(data)
    records.append(dict(file=f'fbx/{name}.fbx', source=url, sha256=hashlib.sha256(data).hexdigest()))
(ROOT/'manifest.json').write_text(json.dumps(dict(publisher='Kenney', pack='Castle Kit', license='CC0-1.0', official='https://kenney.nl/assets/castle-kit', licenseUrl='https://creativecommons.org/publicdomain/zero/1.0/', mirror=f'https://github.com/{REPO}/tree/{commit}', assets=records), indent=2)+'\n')
