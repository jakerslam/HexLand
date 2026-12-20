"""Reload both woodland regions and verify persisted native PCG instances."""
import unreal,json
from pathlib import Path
levels=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
results={}
for seed in (456,789):
    assert levels.load_level('/Game/Tournament/PCG/Region'+str(seed)+'/WoodlandRegion')
    counts={}
    for actor in actors.get_all_level_actors():
        for component in actor.get_components_by_class(unreal.InstancedStaticMeshComponent):
            mesh=component.get_editor_property('static_mesh')
            if mesh:
                name=mesh.get_name()
                counts[name]=counts.get(name,0)+component.get_instance_count()
    assert all(counts.get(name,0)>0 for name in ('Oak_A','Oak_B','Pine_A','Pine_B','Birch_A','Birch_B')), str((seed,counts))
    results[str(seed)]=counts
    unreal.log('HEX_WOODLAND_VERIFIED '+str(seed)+' '+str(counts))
unreal.log('HEX_WOODLAND_RESULTS '+json.dumps(results))
