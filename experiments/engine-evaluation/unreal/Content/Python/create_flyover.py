"""Create a native four-second camera flyover in a disposable preview copy."""
import unreal
levels=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
base='/Game/Generated/HexLandPreview'
path='/Game/Generated/HexLandFlyover'
if not unreal.EditorAssetLibrary.does_asset_exist(path):
    assert unreal.EditorAssetLibrary.duplicate_asset(base,path)
assert levels.load_level(path)
camera=next(a for a in actors.get_all_level_actors() if isinstance(a,unreal.CameraActor))
for a in actors.get_all_level_actors():
    if a.get_actor_label()=='HexLandFlyoverSequence':
        actors.destroy_actor(a)
seq_path='/Game/Generated/LS_HexLandFlyover'
if unreal.EditorAssetLibrary.does_asset_exist(seq_path):
    unreal.EditorAssetLibrary.delete_asset(seq_path)
seq=unreal.AssetToolsHelpers.get_asset_tools().create_asset(
    'LS_HexLandFlyover','/Game/Generated',unreal.LevelSequence,unreal.LevelSequenceFactoryNew())
seq.set_display_rate(unreal.FrameRate(30,1))
seq.set_playback_start(0)
seq.set_playback_end(120)
binding=seq.add_possessable(camera)
track=binding.add_track(unreal.MovieScene3DTransformTrack)
section=track.add_section()
section.set_range(0,120)
channels=section.get_all_channels()
for frame,location in [(0,(420,550,640)),(60,(300,360,330)),(119,(175,-215,150))]:
    loc=unreal.Vector(*location)
    rot=unreal.MathLibrary.find_look_at_rotation(loc,unreal.Vector(0,0,30))
    values=[loc.x,loc.y,loc.z,rot.roll,rot.pitch,rot.yaw,1,1,1]
    for channel,value in zip(channels,values):
        channel.add_key(unreal.FrameNumber(frame),float(value))
sequence_actor=actors.spawn_actor_from_class(unreal.LevelSequenceActor,unreal.Vector(0,0,0))
sequence_actor.set_actor_label('HexLandFlyoverSequence')
sequence_actor.set_sequence(seq)
settings=sequence_actor.get_editor_property('playback_settings')
settings.set_editor_property('auto_play',True)
sequence_actor.set_editor_property('playback_settings',settings)
unreal.EditorAssetLibrary.save_loaded_asset(seq)
unreal.EditorLoadingAndSavingUtils.save_current_level()
