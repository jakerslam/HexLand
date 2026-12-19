"""Import the existing HexLand woodland models into the preview level."""
import json
from pathlib import Path
import unreal
root=Path(__file__).resolve().parents[3]
source=root/'generated-fbx/woodland'
levels=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
assert levels.load_level('/Game/Generated/HexLandPreview')
dest='/Game/Generated/Woodland'
unreal.EditorAssetLibrary.make_directory(dest)
meshes={}
for species in ('oak','pine','birch'):
    task=unreal.AssetImportTask()
    task.filename=str(source/(species+'.fbx'));task.destination_path=dest
    task.destination_name=species;task.automated=True;task.save=True;task.replace_existing=True
    options=unreal.FbxImportUI()
    options.import_as_skeletal=False;options.import_materials=False;options.import_textures=False
    task.options=options
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    mesh=next((unreal.load_asset(p) for p in task.imported_object_paths if isinstance(unreal.load_asset(p),unreal.StaticMesh)),None)
    if not mesh:raise RuntimeError('Missing '+species)
    meshes[species]=mesh
for actor in actors.get_all_level_actors():
    if actor.get_actor_label().startswith('HexTree_'):
        actors.destroy_actor(actor)
wood=unreal.load_asset('/Game/Generated/Surfaces/M_clay')
leaf=unreal.load_asset('/Game/Generated/Surfaces/M_forest')
pine=unreal.load_asset('/Game/Generated/Surfaces/M_mountain')
for i,p in enumerate(json.loads((source/'placements.json').read_text())):
    loc=unreal.Vector(p['x']*100,-p['y']*100,p['z']*100)
    a=actors.spawn_actor_from_class(unreal.StaticMeshActor,loc)
    a.set_actor_label('HexTree_'+str(i))
    a.static_mesh_component.set_static_mesh(meshes[p['species']])
    a.static_mesh_component.set_material(0,wood)
    a.static_mesh_component.set_material(1,pine if p['species']=='pine' else leaf)
    a.set_actor_scale3d(unreal.Vector(p['scale'],p['scale'],p['scale']))
    a.set_actor_rotation(unreal.Rotator(roll=0,pitch=0,yaw=p['yaw']),False)
unreal.EditorLoadingAndSavingUtils.save_current_level()
