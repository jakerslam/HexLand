"""Insert the interaction NPC into an existing tournament level.
Set HEX_TOURNAMENT_LEVEL to a /Game/... package path.
Run in the full editor after compiling HexLandLab.
"""
import os
import unreal

level = os.environ.get('HEX_TOURNAMENT_LEVEL', '/Game/Tournament/Island_native_v6')
levels = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
actors = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
assert levels.load_level(level), 'Could not load ' + level
cls = unreal.load_class(None, '/Script/HexLandLab.HexTournamentVillager')
assert cls, 'Compile HexLandLab first'
existing = [a for a in actors.get_all_level_actors() if a.get_class() == cls]
if not existing:
    starts = [a for a in actors.get_all_level_actors() if isinstance(a, unreal.PlayerStart)]
    assert starts, 'PlayerStart required'
    loc = starts[0].get_actor_location()
    # PlayerStart is two metres above terrain, capsule center is 88 cm up.
    npc = actors.spawn_actor_from_class(cls, unreal.Vector(loc.x + 250, loc.y, loc.z - 112))
    assert npc
    npc.set_actor_label('Tournament villager')
assert unreal.EditorLoadingAndSavingUtils.save_current_level()
unreal.log('TOURNAMENT_VILLAGER_COMPLETE ' + level)
