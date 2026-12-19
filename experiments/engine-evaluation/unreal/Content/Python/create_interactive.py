"""Create an isolated native movement demonstration from the preview."""
import unreal
levels=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
base='/Game/Generated/HexLandPreview'
path='/Game/Generated/HexLandInteractive'
if not unreal.EditorAssetLibrary.does_asset_exist(path):
    assert unreal.EditorAssetLibrary.duplicate_asset(base,path)
assert levels.load_level(path)
for a in actors.get_all_level_actors():
    if isinstance(a,unreal.CameraActor):
        a.set_editor_property('auto_activate_for_player',unreal.AutoReceiveInput.DISABLED)
    if isinstance(a,unreal.PlayerStart):
        actors.destroy_actor(a)
world=unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem).get_editor_world()
settings=world.get_world_settings()
settings.set_editor_property('default_game_mode',unreal.load_class(None,'/Script/HexLandLab.HexLandDemoMode'))
actors.spawn_actor_from_class(unreal.PlayerStart,unreal.Vector(0,-50,110))
unreal.EditorLoadingAndSavingUtils.save_current_level()
