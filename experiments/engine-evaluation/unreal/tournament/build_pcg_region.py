"""Blender: build collision surfaces from the shared world sampler export."""
import bpy,json,math
from pathlib import Path
root=Path(__file__).resolve().parent
data=json.loads((root/'pcg-region.json').read_text())
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
# One world unit equals ten metres in the native client.
verts=[(x*10,y*10,z*10) for x,y,z in data['vertices']]
cells=data['cells']
def owner(face):
    x=sum(data['vertices'][i][0] for i in face)/3
    y=sum(data['vertices'][i][1] for i in face)/3
    return min(cells,key=lambda c:(c['x']-x)**2+(c['y']-y)**2)
forest=[f for f in data['triangles'] if owner(f)['terrain']=='forest']
for name,faces in [('Region',data['triangles']),('ForestSurface',forest)]:
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    for p in mesh.polygons:p.use_smooth=True
    bpy.ops.export_scene.fbx(filepath=str(root/(name+'.fbx')),use_selection=True,axis_forward='-Y',axis_up='Z')
    obj.select_set(False)
