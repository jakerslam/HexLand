"""Configure the generated preview camera for a standalone game launch."""
import unreal
levels=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
assert levels.load_level('/Game/Generated/HexLandPreview')
for actor in actors.get_all_level_actors():
    if isinstance(actor,unreal.CameraActor):
        actor.set_editor_property('auto_activate_for_player',unreal.AutoReceiveInput.PLAYER0)
    if isinstance(actor,unreal.SkyLight):
        actor.get_component_by_class(unreal.SkyLightComponent).set_editor_property('real_time_capture',True)
actors.spawn_actor_from_class(unreal.SkyAtmosphere,unreal.Vector(0,0,0))
unreal.EditorLoadingAndSavingUtils.save_current_level()
unreal.log('HexLand preview camera configured')
