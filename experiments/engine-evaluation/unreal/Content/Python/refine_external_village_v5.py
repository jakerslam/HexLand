"""Replace the poorly imported Poly Haven tree foliage with the Kenney forest kit."""
from pathlib import Path
import math
import unreal

root=Path(unreal.Paths.project_dir()).resolve()
assets=unreal.EditorAssetLibrary
tools=unreal.AssetToolsHelpers.get_asset_tools()
lib=unreal.MaterialEditingLibrary
folder='/Game/HexLand/Acquired/NaturePalette'
palette_path=folder+'/T_KenneyNature'
palette=unreal.load_asset(palette_path) if assets.does_asset_exist(palette_path) else None
if not palette:
    task=unreal.AssetImportTask()
    task.filename=str(root/'acquired/vegetation-tournament/colormap.png')
    task.destination_path=folder
    task.destination_name='T_KenneyNature'
    task.automated=True
    task.save=True
    tools.import_asset_tasks([task])
    palette=unreal.load_asset(palette_path)
assert palette
mat_path=folder+'/M_KenneyNature'
mat=unreal.load_asset(mat_path) if assets.does_asset_exist(mat_path) else None
if not mat:
    mat=tools.create_asset('M_KenneyNature',folder,unreal.Material,unreal.MaterialFactoryNew())
    sample=lib.create_material_expression(mat,unreal.MaterialExpressionTextureSample,-400,0)
    sample.set_editor_property('texture',palette)
    lib.connect_material_property(sample,'RGB',unreal.MaterialProperty.MP_BASE_COLOR)
    rough=lib.create_material_expression(mat,unreal.MaterialExpressionConstant,-400,200)
    rough.set_editor_property('r',.85)
    lib.connect_material_property(rough,'',unreal.MaterialProperty.MP_ROUGHNESS)
    lib.recompile_material(mat)
    assets.save_loaded_asset(mat)
trees=[]
for name in ['K_tree','K_tree-high']:
    source='/Game/HexLand/Acquired/VegetationTournament/'+name+'/StaticMeshes/'+name
    dest=folder+'/'+name
    mesh=unreal.load_asset(dest) if assets.does_asset_exist(dest) else assets.duplicate_asset(source,dest)
    assert isinstance(mesh,unreal.StaticMesh),source
    for i in range(len(mesh.get_editor_property('static_materials'))):
        mesh.set_material(i,mat)
    assets.save_loaded_asset(mesh)
    trees.append(mesh)
dest='/Game/Tournament/Island_external_village_v5'
assert not assets.does_asset_exist(dest)
world=assets.duplicate_asset('/Game/Tournament/Island_external_village_v4',dest)
assert world and assets.save_loaded_asset(world)
levels=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
assert levels.load_level(dest)
count=0
for actor in list(actors.get_all_level_actors()):
    if not actor.get_actor_label().startswith('External village tree'): continue
    center,extent=actor.get_actor_bounds(False)
    yaw=actor.get_actor_rotation().yaw
    mesh=trees[count%len(trees)]
    bounds=mesh.get_bounds(); o=bounds.origin; e=bounds.box_extent
    scale=2*extent.z/max(2*e.z,1)
    c=math.cos(math.radians(yaw)); s=math.sin(math.radians(yaw))
    loc=unreal.Vector(center.x-(c*o.x-s*o.y)*scale,
                      center.y-(s*o.x+c*o.y)*scale,
                      center.z-extent.z-(o.z-e.z)*scale)
    replacement=actors.spawn_actor_from_class(unreal.StaticMeshActor,loc,unreal.Rotator(pitch=0,yaw=yaw,roll=0))
    replacement.static_mesh_component.set_static_mesh(mesh)
    replacement.set_actor_scale3d(unreal.Vector(scale,scale,scale))
    replacement.set_actor_label('External village Kenney tree '+str(count))
    actors.destroy_actor(actor)
    count+=1
assert count>0
unreal.EditorLoadingAndSavingUtils.save_current_level()
unreal.log('HEX_EXTERNAL_VILLAGE_V5_COMPLETE trees='+str(count))
