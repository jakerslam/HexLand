"""Fetch pinned CC0 Quaternius and Kenney models, embedding glTF dependencies."""
import hashlib
import io
import json
from pathlib import Path
import struct
import urllib.request
from PIL import Image

ROOT=Path(__file__).resolve().parent
Q='https://raw.githubusercontent.com/tilakpatell/tilakverse-assets/85064399bbdacc0e8cc50807179490314bc4ff1c/quaternius/stylized-nature-pack/glTF/'
K='https://raw.githubusercontent.com/GeorgeQLe/assets-3d-medieval/ce28cabc1229b4c0a9ac24a6d2e7704c70fc486a/assets/kenney/mini-forest/Models/GLB%20format/'
def get(url):
    return urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'HexLandAssetLab'}),timeout=90).read()
def pad(b,fill=b'\0'): return b+fill*(-len(b)%4)
def pack(d,b):
    j=pad(json.dumps(d,separators=(',',':')).encode(),b' ')
    b=pad(b)
    return struct.pack('<III',0x46546c67,2,28+len(j)+len(b))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(b),0x004e4942)+b
records=[]
for name in ['BirchTree_1','BirchTree_3','MapleTree_1','MapleTree_3','Bush_Large','Grass_Large']:
    raw=get(Q+name+'.gltf'); d=json.loads(raw)
    b=bytearray(get(Q+d['buffers'][0]['uri']))
    d['buffers']=[{'byteLength':0}]
    for im in d.get('images',[]):
        uri=im.pop('uri'); image=Image.open(io.BytesIO(get(Q+uri)))
        image.thumbnail((512,512),Image.Resampling.LANCZOS)
        buf=io.BytesIO();image.save(buf,format='PNG')
        b=bytearray(pad(b)); offset=len(b);b.extend(buf.getvalue())
        views=d.setdefault('bufferViews',[]);im['bufferView']=len(views);im['mimeType']='image/png'
        views.append({'buffer':0,'byteOffset':offset,'byteLength':len(buf.getvalue())})
    d['buffers'][0]['byteLength']=len(b)
    data=pack(d,b); filename='Q_'+name+'.glb';(ROOT/filename).write_bytes(data)
    records.append({'file':filename,'source':Q+name+'.gltf','author':'Quaternius','license':'CC0-1.0',
                    'sha256':hashlib.sha256(data).hexdigest(),'modifications':'Embedded dependencies, textures resized to 512px'})
for name in ['tree','tree-high','plant','rocks-high']:
    data=get(K+name+'.glb')
    (ROOT/('K_'+name+'.glb')).write_bytes(data)
    records.append({'file':'K_'+name+'.glb','source':K+name+'.glb','author':'Kenney','license':'CC0-1.0',
                    'sha256':hashlib.sha256(data).hexdigest(),'modifications':'None'})
palette=get(K+'Textures/colormap.png')
(ROOT/'colormap.png').write_bytes(palette)
(ROOT/'manifest.json').write_text(json.dumps({'assets':records,'paletteSha256':hashlib.sha256(palette).hexdigest(),
 'official':['https://quaternius.com/packs/ultimatestylizednature.html','https://kenney.nl/assets/mini-forest']},indent=2)+'\n')
