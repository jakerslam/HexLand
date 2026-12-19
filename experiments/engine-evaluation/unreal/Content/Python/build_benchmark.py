"""Unverified Unreal editor adapter. Run in the editor after Blender FBX preparation."""
import json
from pathlib import Path
import unreal
root=Path(__file__).resolve().parents[3]
source=root/'generated-fbx'
destination='/Game/Generated'
def import_fbx(name):
    task=unreal.AssetImportTask()
    task.filename=str(source/(name+'.fbx'))
    task.destination_path=destination
    task.destination_name=name
    task.automated=True
    task.save=True
    task.replace_existing=True
    options=unreal.FbxImportUI()
    options.import_mesh=True
    options.import_as_skeletal=False
    options.import_animations=False
    task.options=options
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    return unreal.load_asset(destination+'/'+name)
terrain=import_fbx('terrain')
placements=json.loads((source/'placements.json').read_text())['instances']
assets={p['asset']:import_fbx(p['asset']) for p in placements}
levels=unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem)
actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
if terrain:
    a=actors.spawn_actor_from_class(unreal.StaticMeshActor,unreal.Vector(0,0,0))
    a.static_mesh_component.set_static_mesh(terrain)
for p in placements:
    asset=assets.get(p['asset'])
    if not asset: continue
    actor=actors.spawn_actor_from_class(unreal.StaticMeshActor,unreal.Vector(p['x']*100,-p['y']*100,p['z']*100))
    actor.static_mesh_component.set_static_mesh(asset)
    extent=actor.get_actor_bounds(False)[1]
    factor=p['size']*100/max(1,extent.x*2,extent.y*2,extent.z*2)
    actor.set_actor_scale3d(unreal.Vector(factor,factor,factor))
unreal.log('HexLand benchmark actors imported. Save the level to review.')
