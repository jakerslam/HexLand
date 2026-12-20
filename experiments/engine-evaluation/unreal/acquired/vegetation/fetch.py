"""Fetch pinned Poly Haven CC0 glTF models and dependencies."""
import hashlib,json,urllib.request
from pathlib import Path
root=Path(__file__).resolve().parent
manifest={}
def get(url):
    return urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'HexLand asset research'}),timeout=90).read()
for name in ('fern_02','pine_sapling_small','grass_medium_01'):
    data=json.loads(get('https://api.polyhaven.com/files/'+name))
    gltf=data['gltf']['1k']['gltf']
    folder=root/name
    folder.mkdir(exist_ok=True)
    entries={name+'.gltf':gltf,**gltf.get('include',{})}
    manifest[name]={}
    for relative,entry in entries.items():
        path=folder/relative
        path.parent.mkdir(parents=True,exist_ok=True)
        content=get(entry['url'])
        assert hashlib.md5(content).hexdigest()==entry['md5'],relative
        path.write_bytes(content)
        manifest[name][relative]={'url':entry['url'],'sha256':hashlib.sha256(content).hexdigest()}
(root/'manifest.json').write_text(json.dumps({'license':'CC0-1.0','source':'https://polyhaven.com/','assets':manifest},indent=2)+'\n')
