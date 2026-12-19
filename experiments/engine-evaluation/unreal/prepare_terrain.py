"""Export terrain by surface type so Unreal can assign native materials."""
import bpy
import json
import os
from pathlib import Path
root=Path(__file__).resolve().parents[1]
data=json.loads(Path(os.environ.get('HEX_SCENE_FILE',root/'results/scene.json')).read_text())
out=Path(os.environ.get('HEX_SURFACE_OUTPUT',root/'generated-fbx/terrain-surfaces'))
out.mkdir(parents=True,exist_ok=True)
tiles={t['id']:t['terrain'] for t in data['tiles']}
groups={}
for mesh in data['meshes']:
    groups.setdefault(tiles[mesh['tileId']],[]).append(mesh)
for river in data['rivers']:
    groups.setdefault('river',[]).append(river)
for name,parts in groups.items():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    vertices=[]; faces=[]
    for part in parts:
        offset=len(vertices)
        vertices.extend(part['vertices'])
        faces.extend(tuple(offset+i for i in face) for face in part['triangles'])
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces)
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    obj.select_set(True)
    bpy.context.view_layer.objects.active=obj
    bpy.ops.export_scene.fbx(filepath=str(out/(name+'.fbx')),use_selection=True,
        add_leaf_bones=False,axis_forward='-Z',axis_up='Y')
    print('Exported surface',name)
