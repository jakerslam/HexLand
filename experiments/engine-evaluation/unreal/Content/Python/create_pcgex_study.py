"""Run only in the optional PCGEx-enabled study project, never the production project."""
import unreal
import time

assets=unreal.EditorAssetLibrary
tools=unreal.AssetToolsHelpers.get_asset_tools()
folder='/Game/PCGExStudy'
graph_path=folder+'/WoodlandRelaxGraph'
assert hasattr(unreal,'PCGExLloydRelaxSettings'), 'PCGEx Lloyd node unavailable'
assert not assets.does_asset_exist(graph_path), 'Study graph already exists'
graph=tools.create_asset('WoodlandRelaxGraph',folder,unreal.PCGGraph,None)
query,qs=graph.add_node_of_type(unreal.PCGWorldRayHitSettings)
params=qs.get_editor_property('query_params')
params.set_editor_property('trace_complex',True)
params.set_editor_property('actor_tag_filter',unreal.PCGWorldQueryFilter.REQUIRE)
params.set_editor_property('actor_tags_list','HexForestSurface')
qs.set_editor_property('query_params',params)
sampler,ss=graph.add_node_of_type(unreal.PCGSurfaceSamplerSettings)
ss.set_editor_property('points_per_squared_meter',0.025)
ss.set_editor_property('point_extents',unreal.Vector(160,160,160))
relax,rs=graph.add_node_of_type(unreal.PCGExLloydRelaxSettings)
rs.set_editor_property('iterations',2)
spawner,sp=graph.add_node_of_type(unreal.PCGStaticMeshSpawnerSettings)
sp.set_mesh_selector_type(unreal.PCGMeshSelectorWeighted)
selector=sp.get_editor_property('mesh_selector_parameters')
entries=[]
for name in ['K_tree','K_tree-high','Q_BirchTree_1','Q_BirchTree_3']:
    base='/Game/HexLand/Acquired/VegetationTournament/'+name
    mesh=next((unreal.load_asset(path) for path in assets.list_assets(base,recursive=True)
               if isinstance(unreal.load_asset(path),unreal.StaticMesh)),None)
    assert mesh,name
    entry=unreal.PCGMeshSelectorWeightedEntry()
    desc=entry.get_editor_property('descriptor')
    desc.set_editor_property('static_mesh',mesh)
    entry.set_editor_property('descriptor',desc)
    entry.set_editor_property('weight',1)
    entries.append(entry)
selector.set_editor_property('mesh_entries',entries)
assert graph.add_edge(query,'Out',sampler,'Surface')
assert graph.add_edge(sampler,'Out',relax,'In')
assert graph.add_edge(relax,'Out',spawner,'In')
assert graph.add_edge(spawner,'Out',graph.get_output_node(),'Out')
assert assets.save_loaded_asset(graph)
dest=folder+'/WoodlandRelaxRegion'
world=assets.duplicate_asset('/Game/Tournament/PCG/Region456/WoodlandRegion',dest)
assert world and assets.save_loaded_asset(world)
levels=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
assert levels.load_level(dest)
volume=next(a for a in actors.get_all_level_actors() if isinstance(a,unreal.PCGVolume))
component=volume.get_component_by_class(unreal.PCGComponent)
component.set_graph(graph)
start=time.monotonic()
requested=False
def tick(delta):
    global requested
    elapsed=time.monotonic()-start
    if elapsed>2 and not requested:
        component.call_method('GenerateLocal',args=(True,))
        requested=True
    counts={}
    for actor in actors.get_all_level_actors():
        for c in actor.get_components_by_class(unreal.InstancedStaticMeshComponent):
            mesh=c.get_editor_property('static_mesh')
            if mesh: counts[mesh.get_name()]=counts.get(mesh.get_name(),0)+c.get_instance_count()
    acquired=sum(n for name,n in counts.items() if name.startswith(('K_tree','Q_Birch')))
    if acquired or elapsed>40:
        if acquired:
            unreal.EditorLoadingAndSavingUtils.save_current_level()
            unreal.log('HEX_PCGEX_STUDY_COMPLETE '+str(counts)+' elapsed='+str(elapsed))
        else:
            unreal.log_error('HEX_PCGEX_STUDY_FAILED '+str(counts))
        unreal.unregister_slate_post_tick_callback(handle)
handle=unreal.register_slate_post_tick_callback(tick)
