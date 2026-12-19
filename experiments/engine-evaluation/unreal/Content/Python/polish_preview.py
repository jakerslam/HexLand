"""Apply native materials, water and framing to the generated preview level."""
from pathlib import Path
import unreal
root=Path(__file__).resolve().parents[3]
source=root/'generated-fbx/terrain-surfaces'
levels=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
assert levels.load_level('/Game/Generated/HexLandPreview')
lib=unreal.MaterialEditingLibrary
palette={'mountain':'657a58','clay':'aa7046','forest':'436b40','farmland':'b79742',
         'pasture':'86a65b','lake':'438ea4','desert':'c9a76d','river':'397f91','ocean':'367d99'}
dest='/Game/Generated/Surfaces'
unreal.EditorAssetLibrary.make_directory(dest)
def material(name,color):
    path=dest+'/M_'+name
    if unreal.EditorAssetLibrary.does_asset_exist(path):
        return unreal.load_asset(path)
    mat=unreal.AssetToolsHelpers.get_asset_tools().create_asset('M_'+name,dest,unreal.Material,unreal.MaterialFactoryNew())
    node=lib.create_material_expression(mat,unreal.MaterialExpressionConstant3Vector,-300,0)
    # Hex values are authored in sRGB, converted to linear for the material.
    def linear(v):
        v=v/255
        return v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4
    rgb=[linear(int(color[i:i+2],16)) for i in (0,2,4)]
    node.set_editor_property('constant',unreal.LinearColor(*rgb,1))
    lib.connect_material_property(node,'',unreal.MaterialProperty.MP_BASE_COLOR)
    rough=lib.create_material_expression(mat,unreal.MaterialExpressionConstant,-300,180)
    rough.set_editor_property('r',.25 if name in ('ocean','river','lake') else .85)
    lib.connect_material_property(rough,'',unreal.MaterialProperty.MP_ROUGHNESS)
    lib.recompile_material(mat)
    unreal.EditorAssetLibrary.save_loaded_asset(mat)
    return mat
materials={name:material(name,color) for name,color in palette.items()}
for actor in actors.get_all_level_actors():
    if actor.get_actor_label().startswith('HexSurface_'):
        actors.destroy_actor(actor)
    elif isinstance(actor,unreal.StaticMeshActor):
        mesh=actor.static_mesh_component.get_editor_property('static_mesh')
        if mesh and mesh.get_name()=='HexLandTerrain':
            actors.destroy_actor(actor)
for path in sorted(source.glob('*.fbx')):
    name=path.stem
    task=unreal.AssetImportTask()
    task.filename=str(path);task.destination_path=dest;task.destination_name='SM_'+name
    task.automated=True;task.save=True;task.replace_existing=True
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    mesh=next((unreal.load_asset(p) for p in task.imported_object_paths if isinstance(unreal.load_asset(p),unreal.StaticMesh)),None)
    if not mesh:raise RuntimeError('Import failed: '+name)
    actor=actors.spawn_actor_from_class(unreal.StaticMeshActor,unreal.Vector(0,0,0))
    actor.set_actor_label('HexSurface_'+name)
    actor.static_mesh_component.set_static_mesh(mesh)
    actor.static_mesh_component.set_material(0,materials[name])
ocean=actors.spawn_actor_from_class(unreal.StaticMeshActor,unreal.Vector(0,0,-24))
ocean.set_actor_label('HexSurface_ocean')
ocean.static_mesh_component.set_static_mesh(unreal.load_asset('/Engine/BasicShapes/Plane'))
ocean.static_mesh_component.set_material(0,materials['ocean'])
ocean.set_actor_scale3d(unreal.Vector(35,35,1))
for actor in actors.get_all_level_actors():
    if isinstance(actor,unreal.CameraActor):
        loc=unreal.Vector(420,550,640)
        actor.set_actor_location(loc,False,False)
        actor.set_actor_rotation(unreal.MathLibrary.find_look_at_rotation(loc,unreal.Vector(0,0,0)),False)
unreal.EditorLoadingAndSavingUtils.save_current_level()
unreal.log('HexLand native surface preview saved')
