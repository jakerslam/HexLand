"""Describe generated GLBs without requiring Blender. Run after both Cities asset builds."""
import json,struct
from pathlib import Path
root=Path(__file__).resolve().parents[1]
folder=root/'apps/web/public/assets/cities-knights/models'
def family(name):
    if name.startswith('rider-tier') or name=='horse-batched':return 'cavalry'
    if name.startswith('metropolis'):return 'metropolis'
    if name.startswith('wall') or name=='city-walls':return 'walls'
    if name.startswith(('trade-','politics-','science-')):return 'improvement'
    if name.startswith('barbarian-'):return 'fleet' if name in ['barbarian-flagship','barbarian-longship','barbarian-escort'] else 'characters'
    if name in ['traveling-merchant','merchant-camp','handcart','merchant-cart','covered-wagon','cargo-wagon','carriage']:return 'commerce'
    return 'props'
items={}
for path in sorted(folder.glob('*.glb')):
    data=path.read_bytes()
    magic,version,total=struct.unpack_from('<4sII',data)
    assert (magic,version,total)==(b'glTF',2,len(data))
    length,kind=struct.unpack_from('<II',data,12)
    assert kind==0x4e4f534a
    doc=json.loads(data[20:20+length])
    name=path.stem
    character=name.startswith('barbarian-') and name not in ['barbarian-flagship','barbarian-longship','barbarian-escort'] or name in ['merchant-traveler','merchant-packhorse']
    if name=='horse-batched':source='assets/blender/cavalry/hexland-horse.blend'
    elif character: source=f'assets/blender/cities-knights/{name}.blend'
    else: source=f'assets/blender/cities-knights/{name}.blend' if name.startswith('rider-tier') else 'assets/blender/cities-knights/architecture-master.blend'
    items[name]={
      'family':family(name),'source':source,
      'collection':None if name.startswith('rider-tier') or character else name,
      'runtime':str(path.relative_to(root)),
      'origin':'base-center' if not name.startswith('rider-tier') else 'shared cavalry rig origin',
      'coordinateSystem':'glTF Y-up',
      'materials':[m.get('name','') for m in doc.get('materials',[])],
      'attachments':{n['extras']['attachment']:n.get('translation',[0,0,0]) for n in doc.get('nodes',[]) if 'attachment' in n.get('extras',{})},
      'animations':[a.get('name','') for a in doc.get('animations',[])],
      'license':'Original HexLand artwork',
      'provenance':'Generated from original HexLand Blender components' if not name.startswith('rider-tier') else 'Derived from the original HexLand cavalry rider rig',
    }
    if (folder/'lod1'/path.name).exists():items[name]['lod1']=str((folder/'lod1'/path.name).relative_to(root))
    if family(name)=='improvement':items[name]['thumbnail']=f'apps/web/public/assets/cities-knights/thumbnails/{name}.png'
out=root/'assets/metadata/cities-knights-library.json'
out.write_text(json.dumps(items,indent=2)+'\n')
