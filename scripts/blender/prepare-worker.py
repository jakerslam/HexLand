"""Prepare the proportioned, rigged CC0 Quaternius worker as HexLand's shared human base."""
import bpy
from pathlib import Path

root=Path(__file__).resolve().parents[2]
source=root/'assets/blender/characters/references/quaternius-worker.glb'
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(source))
# Poly Pizza's viewer helper primitives are not part of the authored character.
for name in ['Cube','Icosphere']:
    obj=bpy.data.objects.get(name)
    if obj:
        bpy.data.objects.remove(obj,do_unlink=True)
for obj in bpy.context.scene.objects:
    obj.select_set(True)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets/blender/hexland-worker.blend'))
armature=bpy.data.objects['CharacterArmature'];armature.animation_data_create();armature.animation_data.action=None
for track in list(armature.animation_data.nla_tracks):armature.animation_data.nla_tracks.remove(track)
for suffix in ['Idle_Neutral','Walk','Run','Interact']:
    action=next(action for action in bpy.data.actions if action.name.endswith(suffix))
    track=armature.animation_data.nla_tracks.new();track.name=suffix
    track.strips.new(suffix,int(action.frame_range[0]),action)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(
    filepath=str(root/'apps/web/public/assets/environment/worker.glb'),
    export_format='GLB',use_selection=True,export_apply=True,
    export_animations=True,export_animation_mode='NLA_TRACKS',export_yup=True
)
