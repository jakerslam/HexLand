"""Create the optional ALS playable village using upstream locomotion and camera."""
import math
import unreal

assets=unreal.EditorAssetLibrary
mode=unreal.load_class(None,'/ALS/ALSExtras/Core/B_Als_GameMode.B_Als_GameMode_C')
assert mode, 'Enable the ALS plugin in the isolated study project'
dest='/Game/ALSStudy/Island_als'
assert not assets.does_asset_exist(dest)
world=assets.duplicate_asset('/Game/Tournament/Island_external_village_v5',dest)
assert world and assets.save_loaded_asset(world)
levels=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
assert levels.load_level(dest)
editor_world=unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem).get_editor_world()
settings=editor_world.get_world_settings()
settings.set_editor_property('default_game_mode',mode)
# Same terrain function used by the isolated village generator, in meters.
x,y=-65,14
coast=145+22*math.sin(y/44)+8*math.sin(y/17)
shore=max(-1,min(1,min((coast-x)/20,(x+220+12*math.sin(y/32))/24,(175-abs(y))/24)))
mountain=48*math.exp(-((x+143)/48)**2-((y-90)/54)**2)*(1+0.13*math.sin(x/8+y/13)*math.cos(y/10)+0.05*math.sin(x/3-y/5))
hills=3*math.sin(x/25)*math.cos(y/29)+1.4*math.sin(x/13+y/19)
river=abs(x-(25-1.1252677*y-.00365459*y*y))
channel=max(0,1-river/9) if -165<y<110 else 0
z=-4+(8+hills+mountain)*max(0,shore)-7*channel
for a in list(actors.get_all_level_actors()):
    if isinstance(a,unreal.PlayerStart): actors.destroy_actor(a)
start=actors.spawn_actor_from_class(unreal.PlayerStart,unreal.Vector(x*100,y*100,(z+1.1)*100),
                                   unreal.Rotator(pitch=0,yaw=138,roll=0))
start.set_actor_label('ALS village study start')
unreal.EditorLoadingAndSavingUtils.save_current_level()
unreal.log('HEX_ALS_STUDY_CREATED')
