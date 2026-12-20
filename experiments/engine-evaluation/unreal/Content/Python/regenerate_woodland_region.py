"""Regenerate one region in the editor with -ExecCmds='py <script>'.

Set HEX_PCG_SEED to 456 or 789. The editor exits after saving.
"""
import unreal,time,os
seed=int(os.environ.get('HEX_PCG_SEED','789'))
assert seed in (456,789)
levels=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
assert levels.load_level('/Game/Tournament/PCG/Region'+str(seed)+'/WoodlandRegion')
volume=next(a for a in actors.get_all_level_actors() if isinstance(a,unreal.PCGVolume))
component=volume.get_component_by_class(unreal.PCGComponent)
start=time.monotonic()
requested=False
def tick(delta):
 global requested
 elapsed=time.monotonic()-start
 if elapsed>2 and not requested:
  component.call_method('GenerateLocal',args=(True,))
  requested=True
 counts={}
 for a in actors.get_all_level_actors():
  for c in a.get_components_by_class(unreal.InstancedStaticMeshComponent):
   m=c.get_editor_property('static_mesh')
   if m: counts[m.get_name()]=counts.get(m.get_name(),0)+c.get_instance_count()
 if sum(counts.values()) or elapsed>25:
  unreal.log('WOOD_REGION_RESULT '+str(seed)+' '+str(counts)+' elapsed='+str(elapsed))
  volume.modify()
  volume.get_outer().modify()
  unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True,True)
  unreal.unregister_slate_post_tick_callback(handle)
  unreal.SystemLibrary.execute_console_command(None,'QUIT_EDITOR')
handle=unreal.register_slate_post_tick_callback(tick)
