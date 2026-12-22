"""Render a neutral Blender CPU material swatch; this is not an Unreal asset."""
import bpy
from mathutils import Vector
from pathlib import Path
import sys
import json
root = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
record = json.loads((root / "manifest.json").read_text())
width = record["physicalWidthMeters"]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_plane_add(size=width)
plane = bpy.context.object
material = bpy.data.materials.new(record["id"] + " - foundation candidate")
material.use_nodes = True
nodes, links = material.node_tree.nodes, material.node_tree.links
bsdf = nodes.get("Principled BSDF")
def image(role, colorspace):
    n = nodes.new("ShaderNodeTexImage")
    n.image = bpy.data.images.load(str(root / (role + ".jpg")), check_existing=True)
    assert tuple(n.image.size) == (1024, 1024)
    n.image.colorspace_settings.name = colorspace
    return n
color = image("BaseColor", "sRGB")
links.new(color.outputs["Color"], bsdf.inputs["Base Color"])
rough = image("Roughness", "Non-Color")
links.new(rough.outputs["Color"], bsdf.inputs["Roughness"])
normal = image("NormalGL", "Non-Color")
norm = nodes.new("ShaderNodeNormalMap")
norm.inputs["Strength"].default_value = 0.35
links.new(normal.outputs["Color"], norm.inputs["Color"])
links.new(norm.outputs["Normal"], bsdf.inputs["Normal"])
image("NormalDX", "Non-Color")
image("AO", "Non-Color")
plane.data.materials.append(material)
scene = bpy.context.scene
scene.world = bpy.data.worlds.new("Neutral daylight")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.35,0.35,0.35,1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.45
bpy.ops.object.light_add(type="AREA",location=(-2,-1,3))
light = bpy.context.object
light.rotation_euler = (-light.location).to_track_quat("-Z","Y").to_euler()
light.data.energy = 450
light.data.shape = "DISK"
light.data.size = 2
bpy.ops.object.camera_add(location=(0,0,3))
camera = bpy.context.object
camera.rotation_euler = (-camera.location).to_track_quat("-Z","Y").to_euler()
camera.data.type = "ORTHO"
camera.data.ortho_scale = width
scene.camera = camera
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 32
scene.cycles.use_denoising = False
scene.render.resolution_x = scene.render.resolution_y = 512
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = str(root / "MaterialSwatch.png")
bpy.ops.render.render(write_still=True)
print("STONE_WALL_SWATCH_OK")
