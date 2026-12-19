"""Build a disposable saved HexLand preview level using combined FBX inputs."""
import json
from pathlib import Path
import unreal

root=Path(__file__).resolve().parents[3]
scene=json.loads((root/'results/scene.json').read_text())
source=root/'generated-fbx/combined'
dest='/Game/Generated/Preview'
levels=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)

def import_mesh(name):
    task=unreal.AssetImportTask()
    task.filename=str(source/(name+'.fbx'))
    task.destination_path=dest
    task.destination_name=name
    task.automated=True
    task.save=True
    task.replace_existing=True
    ui=unreal.FbxImportUI()
    ui.import_mesh=True
    ui.import_as_skeletal=False
    ui.import_animations=False
    task.options=ui
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    for path in task.imported_object_paths:
        obj=unreal.load_asset(path)
        if isinstance(obj,unreal.StaticMesh):
            return obj
    raise RuntimeError('No static mesh imported for '+name)

meshes={name:import_mesh(name) for name in ['HexLandTerrain',*scene['assets'].keys()]}
level_path='/Game/Generated/HexLandPreview'
if unreal.EditorAssetLibrary.does_asset_exist(level_path):
    if not levels.load_level(level_path): raise RuntimeError('Could not load preview level')
    # This level is generated exclusively by this script.
    for actor in actors.get_all_level_actors():
        if actor.get_class().get_name() in ('StaticMeshActor', 'DirectionalLight', 'SkyLight', 'CameraActor', 'SkyAtmosphere'):
            actors.destroy_actor(actor)
else:
    if not levels.new_level(level_path): raise RuntimeError('Could not create preview level')

def place(mesh,x,y,z,size=None):
    actor=actors.spawn_actor_from_class(unreal.StaticMeshActor,unreal.Vector(x*100,-y*100,z*100))
    actor.static_mesh_component.set_static_mesh(mesh)
    if size:
        extent=mesh.get_bounds().box_extent
        factor=size*100/max(1,extent.x*2,extent.y*2,extent.z*2)
        actor.set_actor_scale3d(unreal.Vector(factor,factor,factor))
    return actor

place(meshes['HexLandTerrain'],0,0,0)
for item in scene['structures']:
    place(meshes[item['asset']],item['x'],item['y'],item['z'],1.05 if item['asset']=='city' else .72)
for item in scene['instances']:
    place(meshes[item['asset']],item['x'],item['y'],item['z'],item['size'])

sun=actors.spawn_actor_from_class(unreal.DirectionalLight,unreal.Vector(0,0,1500),unreal.Rotator(-50,-35,0))
sun.get_component_by_class(unreal.DirectionalLightComponent).set_intensity(8)
sky=actors.spawn_actor_from_class(unreal.SkyLight,unreal.Vector(0,0,1000))
sky.get_component_by_class(unreal.SkyLightComponent).set_intensity(1)
camera=actors.spawn_actor_from_class(unreal.CameraActor,unreal.Vector(1000,1300,1500))
rotation=unreal.MathLibrary.find_look_at_rotation(camera.get_actor_location(),unreal.Vector(0,0,0))
camera.set_actor_rotation(rotation,False)
unreal.EditorLoadingAndSavingUtils.save_current_level()
try:
    levels.set_level_viewport_camera_info(camera.get_actor_location(),rotation,unreal.Name("Default"))
except Exception as exc:
    unreal.log_warning("Viewport camera setup: "+str(exc))
unreal.log('HexLand preview saved with '+str(len(actors.get_all_level_actors()))+' actors')
