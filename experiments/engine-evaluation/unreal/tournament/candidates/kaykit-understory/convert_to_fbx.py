"""Convert the unmodified KayKit glTF samples for Unreal's FBX importer.

Run with Blender 5.x: blender -b --python convert_to_fbx.py -- <output-dir>
The source glTF and texture remain the licensed, canonical acquired assets.
"""
import bpy
import sys
from pathlib import Path

source = Path(__file__).resolve().parent
args = sys.argv[sys.argv.index("--") + 1:]
if len(args) != 1:
    raise SystemExit("Expected one output directory after --")
output = Path(args[0]).resolve()
output.mkdir(parents=True, exist_ok=True)

for name in ("Bush_4_A_Color1", "Grass_2_A_Color1", "Rock_4_A_Color1"):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    bpy.ops.import_scene.gltf(filepath=str(source / (name + ".gltf")))
    meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    if len(meshes) != 1:
        raise RuntimeError(f"Expected one mesh in {name}, found {len(meshes)}")
    bpy.ops.object.select_all(action="DESELECT")
    meshes[0].select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.export_scene.fbx(
        filepath=str(output / (name + ".fbx")),
        use_selection=True,
        apply_unit_scale=True,
        apply_scale_options="FBX_SCALE_ALL",
        axis_forward="-Z",
        axis_up="Y",
        bake_space_transform=True,
        add_leaf_bones=False,
    )
    print(f"Converted {name}: {tuple(round(axis, 3) for axis in meshes[0].dimensions)}", flush=True)
