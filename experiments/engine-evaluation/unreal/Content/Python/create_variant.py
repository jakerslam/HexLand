"""Generate a second disposable level from a separately exported world."""
import json
import os
from pathlib import Path
import unreal

scene_path=Path(os.environ['HEX_SCENE_FILE'])
surfaces=Path(os.environ['HEX_SURFACE_OUTPUT'])
scene=json.loads(scene_path.read_text())
levels=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
path='/Game/Generated/HexLandVariant'+str(scene['seed'])
if unreal.EditorAssetLibrary.does_asset_exist(path):
    assert levels.load_level(path)
    for actor in actors.get_all_level_actors():
        if actor.get_actor_label().startswith('HexVariant_'):
            actors.destroy_actor(actor)
else:
    assert levels.new_level(path)

for file in sorted(surfaces.glob('*.fbx')):
    name=file.stem
    task=unreal.AssetImportTask()
    task.filename=str(file);task.destination_path='/Game/Generated/Variant'+str(scene['seed'])
    task.destination_name='SM_'+name;task.automated=True;task.save=True;task.replace_existing=True
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    mesh=next((unreal.load_asset(p) for p in task.imported_object_paths if isinstance(unreal.load_asset(p),unreal.StaticMesh)),None)
    if not mesh:raise RuntimeError('Import failed '+name)
    actor=actors.spawn_actor_from_class(unreal.StaticMeshActor,unreal.Vector(0,0,0))
    actor.set_actor_label('HexVariant_Surface_'+name)
    actor.static_mesh_component.set_static_mesh(mesh)
    actor.static_mesh_component.set_material(0,unreal.load_asset('/Game/Generated/Surfaces/M_'+name))

for item in scene['structures']:
    loc=unreal.Vector(item['x']*100,-item['y']*100,item['z']*100)
    mesh=unreal.load_asset('/Game/Generated/Preview/'+item['asset'])
    actor=actors.spawn_actor_from_class(unreal.StaticMeshActor,loc)
    actor.set_actor_label('HexVariant_'+item['nodeId'])
    actor.static_mesh_component.set_static_mesh(mesh)
    extent=mesh.get_bounds().box_extent
    factor=(105 if item['asset']=='city' else 72)/max(1,extent.x*2,extent.y*2,extent.z*2)
    actor.set_actor_scale3d(unreal.Vector(factor,factor,factor))
ocean=actors.spawn_actor_from_class(unreal.StaticMeshActor,unreal.Vector(0,0,-24))
ocean.set_actor_label('HexVariant_Ocean')
ocean.static_mesh_component.set_static_mesh(unreal.load_asset('/Engine/BasicShapes/Plane'))
ocean.static_mesh_component.set_material(0,unreal.load_asset('/Game/Generated/Surfaces/M_ocean'))
ocean.set_actor_scale3d(unreal.Vector(200,200,1))
sun=actors.spawn_actor_from_class(unreal.DirectionalLight,unreal.Vector(0,0,1500),unreal.Rotator(pitch=-50,yaw=-35,roll=0))
sun.set_actor_label('HexVariant_Sun')
sun.get_component_by_class(unreal.DirectionalLightComponent).set_intensity(8)
sky=actors.spawn_actor_from_class(unreal.SkyLight,unreal.Vector(0,0,1000))
sky.set_actor_label('HexVariant_Sky')
sky.get_component_by_class(unreal.SkyLightComponent).set_editor_property('real_time_capture',True)
atmosphere=actors.spawn_actor_from_class(unreal.SkyAtmosphere,unreal.Vector(0,0,0))
atmosphere.set_actor_label('HexVariant_Atmosphere')
camera=actors.spawn_actor_from_class(unreal.CameraActor,unreal.Vector(300,400,500))
camera.set_actor_label('HexVariant_Camera')
camera.set_actor_rotation(unreal.MathLibrary.find_look_at_rotation(camera.get_actor_location(),unreal.Vector(0,0,0)),False)
camera.set_editor_property('auto_activate_for_player',unreal.AutoReceiveInput.PLAYER0)
unreal.EditorLoadingAndSavingUtils.save_current_level()
