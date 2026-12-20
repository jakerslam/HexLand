"""Fetch and embed pinned Quaternius modular glTF dependencies as standalone GLB."""
import urllib.request, json, struct, pathlib, hashlib
ROOT=pathlib.Path(__file__).resolve().parent
REPO='J-Ponzo/gltf-medieval-village-megakit'
COMMIT='21104b4045261c28fc312360841ed1a7b0ac8782'
BASE=f'https://raw.githubusercontent.com/{REPO}/{COMMIT}/glTF/'
NAMES=['Wall_Plaster_Straight','Wall_Plaster_Door_Round','Wall_Plaster_Window_Wide_Round','Wall_Plaster_WoodGrid','Wall_UnevenBrick_Straight','Wall_UnevenBrick_Window_Wide_Round','Roof_RoundTiles_4x4','Roof_RoundTiles_4x6','Roof_Modular_RoundTiles','Roof_Front_Brick4','Roof_FrontSupports','Prop_Chimney','Door_2_Round','Window_Wide_Round1','Floor_Brick','Corner_Exterior_Wood']
cache={}
def get(n):
 if n not in cache: cache[n]=urllib.request.urlopen(BASE+n,timeout=45).read()
 return cache[n]
(ROOT/'glb').mkdir(exist_ok=True)
records=[]
for n in NAMES:
 d=json.loads(get(n+'.gltf'))
 b=bytearray(get(d['buffers'][0]['uri']))
 d['buffers']=[{'byteLength':0}]
 for image in d.get('images',[]):
  raw=get(image.pop('uri'))
  b.extend(b'\0'*(-len(b)%4))
  offset=len(b); b.extend(raw)
  views=d.setdefault('bufferViews',[])
  image['bufferView']=len(views)
  views.append(dict(buffer=0,byteOffset=offset,byteLength=len(raw)))
 d['buffers'][0]['byteLength']=len(b)
 j=json.dumps(d,separators=(',',':')).encode(); j+=b' '*(-len(j)%4)
 b.extend(b'\0'*(-len(b)%4))
 glb=struct.pack('<III',0x46546c67,2,12+8+len(j)+8+len(b))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(b),0x004e4942)+b
 (ROOT/'glb'/f'{n}.glb').write_bytes(glb)
 records.append(dict(file=f'glb/{n}.glb',source=BASE+n+'.gltf',sha256=hashlib.sha256(glb).hexdigest()))
(ROOT/'manifest.json').write_text(json.dumps(dict(author='Quaternius',pack='Medieval Village MegaKit free',license='CC0-1.0',official='https://quaternius.itch.io/medieval-village-megakit',mirror=f'https://github.com/{REPO}/tree/{COMMIT}',assets=records),indent=2)+'\n')
