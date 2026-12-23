"""UNTESTED in Unreal: opt-in visual-only material comparison in a fresh duplicate.
Never use this script on the original map or an active editor checkout.
"""
import json
import os
from pathlib import Path
import unreal

data = json.loads(Path(os.environ["HEX_GROUND_JSON"]).read_text())
seed = data["seed"]
assert seed in (456, 789)
fbx = Path(os.environ["HEX_GROUND_OUTPUT"]).resolve()
assert fbx.is_file()
source = f"/Game/Tournament/Island_kaykit_understory_{seed}"
target = f"/Game/Tournament/Island_kaykit_web_ground_{seed}"
folder = f"/Game/Tournament/PCG/Region{seed}/WebGroundStudy"
asset = folder + "/RegionWebGround"
lib = unreal.EditorAssetLibrary
assert lib.does_asset_exist(source), source
assert not lib.does_asset_exist(target) and not lib.does_asset_exist(asset), "Use a fresh isolated checkout"
biomes = set(data["faceBiomes"])
materials = {name: unreal.load_asset("/Game/HexLand/WebGround/MI_" + name) for name in biomes}
assert all(materials.values()), "Existing WebGround instances required"

task = unreal.AssetImportTask()
task.filename = str(fbx)
task.destination_path = folder
task.destination_name = "RegionWebGround"
task.automated = True
task.save = True
task.replace_existing = False
opts = unreal.FbxImportUI()
opts.import_mesh = True
opts.import_as_skeletal = False
opts.import_animations = False
opts.import_materials = False
opts.import_textures = False
opts.static_mesh_import_data.combine_meshes = True
opts.static_mesh_import_data.vertex_color_import_option = unreal.VertexColorImportOption.REPLACE
task.options = opts
unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
mesh = unreal.load_asset(asset)
assert isinstance(mesh, unreal.StaticMesh), asset

# Do not replace the original collidable terrain mesh, even in the duplicate.
# The new actor is a visual-only overlay at the identical transform.
assert lib.duplicate_asset(source, target)
editor = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
actors = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
assert editor.load_level(target)
land = [a for a in actors.get_all_level_actors() if a.get_actor_label() == f"Authoritative Classic region seed {seed}"]
assert len(land) == 1
land = land[0]
original_component = land.static_mesh_component
assert original_component.get_editor_property("static_mesh").get_name() == "RegionHexSixSides"
visual = actors.spawn_actor_from_class(unreal.StaticMeshActor, land.get_actor_location(), land.get_actor_rotation())
visual.set_actor_label("WebGround visual-only terrain")
visual.set_actor_scale3d(land.get_actor_scale3d())
component = visual.static_mesh_component
component.set_static_mesh(mesh)
component.set_collision_enabled(unreal.CollisionEnabled.NO_COLLISION)
visual.set_actor_enable_collision(False)
slots = [str(name) for name in component.get_material_slot_names()]
assert len(slots) == len(biomes) and set(slots) == biomes, ("Unexpected imported slots", slots)
for i, name in enumerate(slots):
    component.set_material(i, materials[name])
old_origin, old_extent = land.get_actor_bounds(False)
new_origin, new_extent = visual.get_actor_bounds(False)
def xyz(v):
    return [v.x, v.y, v.z]
assert all(abs(a-b) <= 1 for a,b in zip(xyz(old_origin)+xyz(old_extent),xyz(new_origin)+xyz(new_extent))), "Bounds differ"
original_component.set_visibility(False)
assert editor.save_current_level()
unreal.log("HEX_WEB_GROUND_STUDY_PREPARED " + json.dumps({
    "seed": seed, "source": source, "target": target, "slots": slots,
    "originCm": xyz(new_origin), "extentCm": xyz(new_extent), "originalCollisionUnchanged": True,
    "notice": "Native render and actual vertex-color import still need validation"
}))
