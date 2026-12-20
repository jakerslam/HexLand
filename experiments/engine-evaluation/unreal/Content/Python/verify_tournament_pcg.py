"""Inspect the saved PCG demonstration in the full Unreal Editor."""
import unreal
levels=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
assert levels.load_level('/Game/Tournament/PCG/Island_PCG_Demo')
total=0
counts={}
for actor in actors.get_all_level_actors():
    for component in actor.get_components_by_class(unreal.InstancedStaticMeshComponent):
        count=component.get_instance_count()
        total+=count
        mesh=component.get_editor_property('static_mesh')
        name=mesh.get_name() if mesh else 'None'
        counts[name]=counts.get(name,0)+count
        unreal.log('HEX_PCG_INSTANCE '+actor.get_actor_label()+' '+str(count))
unreal.log('HEX_PCG_TOTAL '+str(total))
assert total>0,'No generated PCG instances found'

unreal.log('HEX_PCG_VARIANTS '+str(counts))
assert all(counts.get(name,0)>0 for name in ['tree_single_A','tree_single_B','trees_A_medium']),counts
