"""Prepare skinned GLBs as one FBX mesh and skeleton, with baked action clips."""
import bpy,json,os
from pathlib import Path
root=Path(__file__).resolve().parents[1]
repo=root.parents[2]
out=root/'generated-fbx/migration'
out.mkdir(parents=True,exist_ok=True)
selected=set(filter(None,os.environ.get('HEX_IMPORT_IDS','').split(',')))
for entry in json.loads((root/'migration/registry.json').read_text())['assets']:
    if entry['kind']!='skeletal' or selected and entry['id'] not in selected:continue
    target=out/(entry['id'].replace('/','__')+'.fbx')
    source=repo/'apps/web/public'/entry['source']
    if target.exists() and target.stat().st_mtime>=source.stat().st_mtime:continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(source))
    arms=[o for o in bpy.context.scene.objects if o.type=='ARMATURE']
    if len(arms)!=1:raise RuntimeError('Expected one shared armature: '+entry['id'])
    arm=arms[0]
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH' and
            any(m.type=='ARMATURE' and m.object==arm for m in o.modifiers)]
    if not meshes:raise RuntimeError('No skinned mesh: '+entry['id'])
    bpy.ops.object.select_all(action='DESELECT')
    for mesh in meshes:mesh.select_set(True)
    bpy.context.view_layer.objects.active=meshes[0]
    if len(meshes)>1:bpy.ops.object.join()
    mesh=bpy.context.view_layer.objects.active
    mesh.name=entry['destination'].split('/')[-1]
    arm.select_set(True)
    bpy.ops.export_scene.fbx(filepath=str(target),use_selection=True,add_leaf_bones=False,
        bake_anim=True,bake_anim_use_all_actions=True,bake_anim_use_nla_strips=True,
        axis_forward='-Y',axis_up='Z')
    print('HEX_SKELETAL_PREPARED',entry['id'])
