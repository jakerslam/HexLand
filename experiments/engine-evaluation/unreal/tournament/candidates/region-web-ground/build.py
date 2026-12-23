"""Blender 4.3+: prepare a visual-only FBX with original geometry, UVs and linear vertex pigments."""
import bpy
import hashlib
import json
import os
from pathlib import Path

source = Path(os.environ["HEX_GROUND_JSON"]).resolve()
out = Path(os.environ["HEX_GROUND_OUTPUT"]).resolve()
data = json.loads(source.read_text())
assert out.suffix == ".fbx" and not out.exists(), "Use a fresh output path"
assert len(data["vertices"]) == len(data["pigments"]) == len(data["uvs"])
assert len(data["triangles"]) == len(data["faceBiomes"])
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
verts = [tuple(v * 10 for v in p) for p in data["vertices"]]
mesh = bpy.data.meshes.new("RegionWebGround")
mesh.from_pydata(verts, [], data["triangles"])
mesh.update()
obj = bpy.data.objects.new("RegionWebGround", mesh)
bpy.context.collection.objects.link(obj)
bpy.context.view_layer.objects.active = obj
obj.select_set(True)
biomes = sorted(set(data["faceBiomes"]))
for name in biomes:
    material = bpy.data.materials.new(name)
    mesh.materials.append(material)
for poly, name in zip(mesh.polygons, data["faceBiomes"], strict=True):
    poly.material_index = biomes.index(name)
    poly.use_smooth = True
uv = mesh.uv_layers.new(name="UVMap")
colors = mesh.color_attributes.new(name="HexPigment", type="FLOAT_COLOR", domain="CORNER")
mesh.color_attributes.active_color = colors
# Creating another mesh attribute can invalidate Blender RNA handles. Reacquire
# both layers after allocation, before filling any data.
uv = mesh.uv_layers["UVMap"]
colors = mesh.color_attributes["HexPigment"]
for loop in mesh.loops:
    uv.data[loop.index].uv = data["uvs"][loop.vertex_index]
    colors.data[loop.index].color = data["pigments"][loop.vertex_index]
# Keeps exactly the same unit and axis conventions as build_pcg_region.py.
bpy.ops.export_scene.fbx(filepath=str(out), use_selection=True, axis_forward="-Y", axis_up="Z", colors_type="LINEAR")
assert out.is_file() and out.stat().st_size > 0
print("HEX_REGION_WEB_GROUND", json.dumps({"seed": data["seed"], "vertices": len(mesh.vertices),
    "triangles": len(mesh.polygons), "biomes": biomes, "sha256": hashlib.sha256(out.read_bytes()).hexdigest()}))
