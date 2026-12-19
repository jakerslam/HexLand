"""Flatten static GLB scene hierarchies per asset, retaining materials and UVs.
Run with Blender in background. Skinned sources remain untouched. Animated static assets become a still
representation and require separate animation integration.
"""
import bpy,json,os
from pathlib import Path
root=Path(__file__).resolve().parents[1]
repo=root.parents[2]
registry=json.loads((root/'migration/registry.json').read_text())
out=root/'generated-fbx/migration'
out.mkdir(parents=True,exist_ok=True)
selected=set(filter(None,os.environ.get('HEX_IMPORT_IDS','').split(',')))
for entry in registry['assets']:
    if entry['kind']!='static' or selected and entry['id'] not in selected:continue
    target=out/(entry['id'].replace('/','__')+'.glb')
    source=repo/'apps/web/public'/entry['source']
    if target.exists() and target.stat().st_mtime>=source.stat().st_mtime:continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(source))
    deps=bpy.context.evaluated_depsgraph_get()
    copies=[]
    for obj in list(bpy.context.scene.objects):
        if obj.type!='MESH':continue
        mesh=bpy.data.meshes.new_from_object(obj.evaluated_get(deps))
        mesh.transform(obj.matrix_world)
        copy=bpy.data.objects.new('part',mesh)
        bpy.context.collection.objects.link(copy);copies.append(copy)
    if not copies:raise RuntimeError('No geometry in '+str(source))
    bpy.ops.object.select_all(action='DESELECT')
    for obj in copies:obj.select_set(True)
    bpy.context.view_layer.objects.active=copies[0]
    bpy.ops.object.join()
    obj=bpy.context.view_layer.objects.active
    obj.name=entry['destination'].split('/')[-1]
    bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',use_selection=True,
        export_apply=True,export_animations=False)
    print('HEX_PREPARED',entry['id'],target)
