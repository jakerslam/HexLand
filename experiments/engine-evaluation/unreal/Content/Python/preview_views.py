"""Correct tree orientation and derive camera studies from the generated level."""
import json
from pathlib import Path
import unreal
root=Path(__file__).resolve().parents[3]
placements=json.loads((root/'generated-fbx/woodland/placements.json').read_text())
levels=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
base='/Game/Generated/HexLandPreview'
assert levels.load_level(base)
for a in actors.get_all_level_actors():
    label=a.get_actor_label()
    if label.startswith('HexTree_'):
        p=placements[int(label.split('_')[-1])]
        a.set_actor_rotation(unreal.Rotator(roll=0,pitch=0,yaw=p['yaw']),False)
    if label=='HexSurface_ocean':
        a.set_actor_scale3d(unreal.Vector(200,200,1))
unreal.EditorLoadingAndSavingUtils.save_current_level()
views={
    'Terrain':((260,-300,155),(0,0,30)),
    'Settlement':((175,-215,150),(0,0,30)),
    'Character':((85,-120,70),(-25,0,35)),
    'GoldenHour':((420,550,640),(0,0,0)),
}
for name,(loc,target) in views.items():
    path='/Game/Generated/HexLand'+name
    if unreal.EditorAssetLibrary.does_asset_exist(path):
        unreal.EditorAssetLibrary.delete_asset(path)
    if not unreal.EditorAssetLibrary.duplicate_asset(base,path):
        raise RuntimeError('Could not duplicate '+path)
    assert levels.load_level(path)
    for a in actors.get_all_level_actors():
        if isinstance(a,unreal.CameraActor):
            location=unreal.Vector(*loc)
            a.set_actor_location(location,False,False)
            a.set_actor_rotation(unreal.MathLibrary.find_look_at_rotation(location,unreal.Vector(*target)),False)
        if name=='GoldenHour' and isinstance(a,unreal.DirectionalLight):
            light=a.get_component_by_class(unreal.DirectionalLightComponent)
            light.set_intensity(4)
            light.set_light_color(unreal.LinearColor(1,.64,.34,1))
    unreal.EditorLoadingAndSavingUtils.save_current_level()
