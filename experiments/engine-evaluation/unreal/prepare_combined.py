"""Create single-mesh FBX inputs for the Unreal static preview in Blender."""
import bpy
from pathlib import Path
root=Path(__file__).resolve().parents[1]
repo=root.parents[1]
import json
scene=json.loads((root/'results/scene.json').read_text())
out=root/'generated-fbx'/'combined'
out.mkdir(parents=True,exist_ok=True)
for key,path in scene['assets'].items():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    bpy.ops.import_scene.gltf(filepath=str(repo/'apps/web/public'/path.lstrip('/')))
    objects=[o for o in bpy.context.scene.objects if o.type=='MESH']
    if not objects: raise RuntimeError('No mesh for '+key)
    # Bake the imported transforms into a common origin before joining.
    deps=bpy.context.evaluated_depsgraph_get()
    copies=[]
    for obj in objects:
        ev=obj.evaluated_get(deps)
        mesh=bpy.data.meshes.new_from_object(ev)
        mesh.transform(obj.matrix_world)
        copy=bpy.data.objects.new(key,mesh)
        bpy.context.collection.objects.link(copy)
        copies.append(copy)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in copies: obj.select_set(True)
    bpy.context.view_layer.objects.active=copies[0]
    bpy.ops.object.join()
    merged=bpy.context.view_layer.objects.active
    merged.name=key
    bpy.ops.export_scene.fbx(filepath=str(out/(key+'.fbx')),use_selection=True,
        add_leaf_bones=False,axis_forward='-Z',axis_up='Y',embed_textures=False)
    print('Combined',key,len(merged.data.vertices))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.fbx(filepath=str(root/'generated-fbx'/'terrain.fbx'))
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
bpy.ops.object.select_all(action='DESELECT')
for obj in meshes: obj.select_set(True)
bpy.context.view_layer.objects.active=meshes[0]
bpy.ops.object.join()
terrain=bpy.context.view_layer.objects.active
terrain.name='HexLandTerrain'
bpy.ops.export_scene.fbx(filepath=str(out/'HexLandTerrain.fbx'),use_selection=True,
    add_leaf_bones=False,axis_forward='-Z',axis_up='Y',embed_textures=False)
print('Combined terrain',len(terrain.data.vertices))
