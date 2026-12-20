"""Downsample embedded textures once per unique image for study imports. Requires Pillow."""
import pathlib,json,struct,io,hashlib
from PIL import Image
root=pathlib.Path(__file__).resolve().parent
m=json.loads((root/'manifest.json').read_text())
cache={}
for rec in m['assets']:
 p=root/rec['file']; raw=p.read_bytes(); jl=struct.unpack_from('<I',raw,12)[0]; d=json.loads(raw[20:20+jl]); b=raw[28+jl:]; out=bytearray()
 images={im['bufferView'] for im in d.get('images',[]) if 'bufferView' in im}
 for i,v in enumerate(d['bufferViews']):
  chunk=b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
  if i in images:
   key=hashlib.sha256(chunk).digest()
   if key not in cache:
    img=Image.open(io.BytesIO(chunk)); img.thumbnail((512,512),Image.Resampling.LANCZOS)
    buf=io.BytesIO(); img.save(buf,format='PNG',compress_level=1); cache[key]=buf.getvalue()
   chunk=cache[key]
  out.extend(b'\0'*(-len(out)%4)); v['byteOffset']=len(out); v['byteLength']=len(chunk); out.extend(chunk)
 d['buffers'][0]['byteLength']=len(out)
 j=json.dumps(d,separators=(',',':')).encode(); j+=b' '*((-len(j))%4); out.extend(b'\0'*(-len(out)%4))
 glb=struct.pack('<III',0x46546c67,2,28+len(j)+len(out))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(out),0x004e4942)+out
 p.write_bytes(glb); rec['sha256']=hashlib.sha256(glb).hexdigest()
m['modifications']='Embedded glTF dependencies; resized textures to maximum 512 pixels for study.'
(root/'manifest.json').write_text(json.dumps(m,indent=2)+'\n')
