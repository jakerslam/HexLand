"""Create a separate PCG level from the authoritative Classic region export.
Run in the full editor with -ExecutePythonScript after building the project.
"""
import unreal, os, time
from pathlib import Path

project=Path(unreal.Paths.project_dir()).resolve()
levels=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
tools=unreal.AssetToolsHelpers.get_asset_tools()
seed=int(os.environ.get('HEX_PCG_SEED','456'))
assert seed != 123, 'Preserve original PCG study'
folder='/Game/Tournament/PCG/Region'+str(seed)
source=project/'tournament'/'regions'/str(seed)
started=time.monotonic()
def load_surface(name):
    path=folder+'/'+name
    if not unreal.EditorAssetLibrary.does_asset_exist(path):
        task=unreal.AssetImportTask()
        task.filename=str(source/(name+'.fbx'))
        task.destination_path=folder
        task.destination_name=name
        task.automated=True
        task.save=True
        ui=unreal.FbxImportUI()
        ui.import_mesh=True
        ui.import_as_skeletal=False
        ui.import_animations=False
        ui.static_mesh_import_data.combine_meshes=True
        task.options=ui
        tools.import_asset_tasks([task])
    mesh=unreal.load_asset(path)
    assert isinstance(mesh,unreal.StaticMesh),path
    try:
        mesh.get_editor_property('body_setup').set_editor_property('collision_trace_flag',unreal.CollisionTraceFlag.CTF_USE_COMPLEX_AS_SIMPLE)
        unreal.EditorAssetLibrary.save_loaded_asset(mesh)
    except Exception as e:
        unreal.log_warning('PCG collision setup: '+str(e))
    return mesh
region=load_surface('Region')
forest=load_surface('ForestSurface')
level=folder+'/WoodlandRegion'
assert not unreal.EditorAssetLibrary.does_asset_exist(level), 'PCG level already exists'
assert levels.new_level(level)
def place(mesh,label):
    actor=actors.spawn_actor_from_class(unreal.StaticMeshActor,unreal.Vector())
    actor.static_mesh_component.set_static_mesh(mesh)
    actor.set_actor_label(label)
    return actor
land=place(region,'Authoritative Classic region seed '+str(seed))
surface=place(forest,'Forest cells for PCG sampling')
surface.tags=[unreal.Name('HexForestSurface')]
surface.static_mesh_component.set_visibility(False)
surface.set_actor_enable_collision(True)

graph_folder='/Game/Tournament/PCG'
graph_path=graph_folder+'/WoodlandGraph'
graph=unreal.load_asset(graph_path) if unreal.EditorAssetLibrary.does_asset_exist(graph_path) else None
if not graph:
    graph=tools.create_asset('WoodlandGraph',graph_folder,unreal.PCGGraph,None)
    assert graph
    query,qs=graph.add_node_of_type(unreal.PCGWorldRayHitSettings)
    params=qs.get_editor_property('query_params')
    params.set_editor_property('trace_complex',True)
    params.set_editor_property('actor_tag_filter',unreal.PCGWorldQueryFilter.REQUIRE)
    params.set_editor_property('actor_tags_list','HexForestSurface')
    qs.set_editor_property('query_params',params)
    sampler,ss=graph.add_node_of_type(unreal.PCGSurfaceSamplerSettings)
    ss.set_editor_property('points_per_squared_meter',0.025)
    ss.set_editor_property('point_extents',unreal.Vector(160,160,160))
    spawner,sp=graph.add_node_of_type(unreal.PCGStaticMeshSpawnerSettings)
    sp.set_mesh_selector_type(unreal.PCGMeshSelectorWeighted)
    selector=sp.get_editor_property('mesh_selector_parameters')
    entries=[]
    for name in ['Oak_A','Oak_B','Pine_A','Pine_B','Birch_A','Birch_B']:
        mesh=unreal.load_asset('/Game/HexLand/Woodland/'+name)
        assert mesh
        entry=unreal.PCGMeshSelectorWeightedEntry()
        desc=entry.get_editor_property('descriptor')
        desc.set_editor_property('static_mesh',mesh)
        entry.set_editor_property('descriptor',desc)
        entry.set_editor_property('weight',1)
        entries.append(entry)
    selector.set_editor_property('mesh_entries',entries)
    assert graph.add_edge(query,'Out',sampler,'Surface')
    assert graph.add_edge(sampler,'Out',spawner,'In')
    graph.add_edge(spawner,'Out',graph.get_output_node(),'In')
    unreal.EditorAssetLibrary.save_loaded_asset(graph)
volume=actors.spawn_actor_from_class(unreal.PCGVolume,unreal.Vector())
volume.set_actor_label('Forest PCG region')
origin,extent=region.get_bounds().origin,region.get_bounds().box_extent
volume_origin,volume_extent=volume.get_actor_bounds(False)
volume.set_actor_scale3d(unreal.Vector(extent.x/max(volume_extent.x,1),extent.y/max(volume_extent.y,1),extent.z/max(volume_extent.z,1)))
volume.set_actor_location(origin,False,False)
# Brush bounds can be initialized lazily. Correct using the actual scaled bounds.
vo,ve=volume.get_actor_bounds(False)
scale=volume.get_actor_scale3d()
volume.set_actor_scale3d(unreal.Vector(scale.x*extent.x/max(ve.x,0.01),scale.y*extent.y/max(ve.y,0.01),scale.z*max(extent.z,1000)/max(ve.z,0.01)))
vo,ve=volume.get_actor_bounds(False)
volume.set_actor_location(volume.get_actor_location()+origin-vo,False,False)
component=volume.get_component_by_class(unreal.PCGComponent)
assert component
component.set_graph(graph)
component.set_editor_property('seed',seed)
component.call_method('GenerateLocal',args=(True,))
sun=actors.spawn_actor_from_class(unreal.DirectionalLight,unreal.Vector(0,0,10000),unreal.Rotator(-35,-35,0))
sun.get_component_by_class(unreal.DirectionalLightComponent).set_intensity(6)
sky=actors.spawn_actor_from_class(unreal.SkyLight,unreal.Vector(0,0,10000))
sky.get_component_by_class(unreal.SkyLightComponent).set_intensity(1)
actors.spawn_actor_from_class(unreal.SkyAtmosphere,unreal.Vector())
unreal.EditorLoadingAndSavingUtils.save_current_level()
unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True,True)
unreal.log('HEX_PCG_REGION_CREATED '+level+' seconds='+str(time.monotonic()-started))
