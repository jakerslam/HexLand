"""Round-trip-check the FBX, then render an explicitly offline material-input preview."""
import bpy
from collections import Counter
import json
import math
import os
from pathlib import Path
from mathutils import Vector
from mathutils.kdtree import KDTree

data = json.loads(Path(os.environ["HEX_GROUND_JSON"]).read_text())
fbx = Path(os.environ["HEX_GROUND_OUTPUT"])
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.fbx(filepath=str(fbx), colors_type="LINEAR")
objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
assert len(objs) == 1
obj = objs[0]
mesh = obj.data
assert len(mesh.polygons) == len(data["triangles"])
assert len(mesh.vertices) == len(data["vertices"])
assert mesh.uv_layers.active and mesh.color_attributes.active_color
color = mesh.color_attributes.active_color
uv = mesh.uv_layers.active
# FBX does not promise the same face or vertex indices. Match each triangle by
# the original world-space points and its material name, checking every corner.
def point_key(point):
    return tuple(round(float(v), 4) for v in point)
source_points = [Vector([v * 10 for v in xyz]) for xyz in data["vertices"]]
tree = KDTree(len(source_points))
for i, point in enumerate(source_points):
    tree.insert(point, i)
tree.balance()
def imported_key(point):
    original, _, distance = tree.find(point)
    assert distance < 0.0001, distance
    return point_key(original)
expected = {}
for face, name in zip(data["triangles"], data["faceBiomes"], strict=True):
    corners = {point_key(source_points[i]): (data["pigments"][i], data["uvs"][i]) for i in face}
    key = tuple(sorted(corners))
    assert key not in expected, "Unexpected duplicate triangle"
    expected[key] = (name, corners)
counts = Counter()
max_color = max_uv = 0
for face in mesh.polygons:
    corners = {imported_key(obj.matrix_world @ mesh.vertices[mesh.loops[i].vertex_index].co): i for i in face.loop_indices}
    name, source = expected.pop(tuple(sorted(corners)))
    assert mesh.materials[face.material_index].name == name
    counts[name] += 1
    for key, i in corners.items():
        pigment, tex = source[key]
        color_index = i if color.domain == "CORNER" else mesh.loops[i].vertex_index
        max_color = max(max_color, max(abs(a-b) for a,b in zip(pigment,color.data[color_index].color)))
        max_uv = max(max_uv, max(abs(a-b) for a,b in zip(tex,uv.data[i].uv)))
assert not expected and max_color < 0.005 and max_uv < 0.0001, (max_color, max_uv)
# Coincident border vertices must agree in pigment (continuous world sampler).
seams = {}
max_seam = 0
for xyz, pigment in zip(data["vertices"], data["pigments"]):
    key = tuple(round(v, 7) for v in xyz[:2])
    if key in seams:
        max_seam = max(max_seam, max(abs(a-b) for a,b in zip(pigment,seams[key])))
    seams[key] = pigment
assert max_seam < 0.0001, max_seam
result = {"seed":data["seed"],"vertices":len(mesh.vertices),"triangles":len(mesh.polygons),"faceCounts":dict(counts),
          "maxColorError":max_color,"maxUvError":max_uv,"maxSeamColorDelta":max_seam,
          "distinctPigments":len({tuple(round(v,4) for v in p) for p in data["pigments"]})}
assert result["distinctPigments"] > 20
print("HEX_FBX_ROUNDTRIP", json.dumps(result))
if not os.environ.get("HEX_GROUND_PREVIEW"):
    exit()
textures = Path(os.environ["HEX_GROUND_TEXTURES"])
profiles = {"pasture":("grass",1.2,.42,.96),"forest":("soil",1.15,.34,.99),
            "farmland":("soil",1.25,.34,.99),"clay":("soil",1.08,.42,.98),
            "desert":("soil",1.35,.30,.99),"mountain":("stone",.95,.46,.96)}
for material in mesh.materials:
    tex,scale,influence,roughness=profiles[material.name]
    material.use_nodes=True
    nodes,links=material.node_tree.nodes,material.node_tree.links
    nodes.clear()
    shader=nodes.new("ShaderNodeBsdfPrincipled");shader.inputs["Roughness"].default_value=roughness
    output=nodes.new("ShaderNodeOutputMaterial");links.new(shader.outputs[0],output.inputs["Surface"])
    vertex=nodes.new("ShaderNodeVertexColor");vertex.layer_name=color.name
    coords=nodes.new("ShaderNodeTexCoord")
    vector=nodes.new("ShaderNodeVectorMath");vector.operation="SCALE";vector.inputs[3].default_value=scale
    links.new(coords.outputs["UV"],vector.inputs[0])
    image=nodes.new("ShaderNodeTexImage");image.image=bpy.data.images.load(str(textures/f"web-{tex}.png"),check_existing=True)
    links.new(vector.outputs[0],image.inputs["Vector"])
    mix=nodes.new("ShaderNodeMixRGB");mix.inputs[0].default_value=influence;mix.inputs[1].default_value=(1,1,1,1)
    links.new(image.outputs["Color"],mix.inputs[2])
    mul=nodes.new("ShaderNodeMixRGB");mul.blend_type="MULTIPLY";mul.inputs[0].default_value=1
    links.new(vertex.outputs["Color"],mul.inputs[1]);links.new(mix.outputs[0],mul.inputs[2]);links.new(mul.outputs[0],shader.inputs["Base Color"])
# Not native lighting, no PCG or water; simple neutral backdrop and matched camera.
scene=bpy.context.scene
bpy.ops.object.camera_add(location=(65,-95,140))
camera=bpy.context.object;camera.rotation_euler=(Vector((0,0,0))-camera.location).to_track_quat("-Z","Y").to_euler()
camera.data.type="ORTHO";camera.data.ortho_scale=100;scene.camera=camera
bpy.ops.object.light_add(type="SUN", location=(20,-40,100))
sun=bpy.context.object;sun.rotation_euler=(math.radians(28),math.radians(-30),math.radians(-25));sun.data.energy=2.8;sun.data.angle=.12
scene.world.use_nodes=True
scene.world.node_tree.nodes["Background"].inputs[0].default_value=(.28,.34,.44,1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value=.7
scene.render.engine="CYCLES";scene.cycles.device="CPU";scene.cycles.samples=12;scene.cycles.use_denoising=False
scene.view_settings.view_transform="AgX"
scene.render.resolution_x=900;scene.render.resolution_y=700;scene.render.resolution_percentage=100
scene.render.image_settings.file_format="PNG";scene.render.filepath=os.environ["HEX_GROUND_PREVIEW"]
bpy.ops.render.render(write_still=True)
