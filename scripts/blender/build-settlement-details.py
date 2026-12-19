"""Editable HexLand settlement props. Run with Blender in background."""
import bpy
import math
from pathlib import Path

root = Path(__file__).resolve().parents[2]
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

def material(name, color, roughness=.85, metallic=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metallic
    return mat

wood = material('Weathered oak', (.36,.22,.10))
light = material('Fresh timber edges', (.49,.31,.15))
iron = material('Dark iron', (.10,.09,.07), .65, .25)
leaf = material('Garden foliage', (.16,.30,.08))
flower = material('Flower petals', (.74,.48,.22))

def family(name):
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col

def finish(obj, name, mat, col, bevel=0):
    obj.name = name
    for collection in list(obj.users_collection):
        collection.objects.unlink(obj)
    col.objects.link(obj)
    obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new('Hand-finished edges', 'BEVEL')
        mod.width = bevel
        mod.segments = 2
        obj.modifiers.new('Weighted normals', 'WEIGHTED_NORMAL')
    return obj

def box(col, name, pos, size, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    obj = bpy.context.object
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(obj, name, mat, col, .008)

def cylinder(col, name, pos, radius, depth, mat, rotation=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=radius, depth=depth,
        location=pos, rotation=rotation)
    return finish(bpy.context.object, name, mat, col, .004)

crate = family('Crate')
box(crate, 'Body', (0,0,.055), (.11,.11,.11), wood)
for x in (-.045,0,.045):
    box(crate, 'Front slat', (x,-.058,.055), (.032,.012,.095), light)
for z in (.008,.102):
    box(crate, 'Rail', (0,-.067,z), (.12,.015,.014), wood)

barrel = family('Barrel')
for z, radius, depth in ((.018,.047,.035),(.06,.055,.055),(.105,.047,.035)):
    cylinder(barrel, 'Staves', (0,0,z), radius, depth, wood)
for z in (.04,.085):
    cylinder(barrel, 'Iron hoop', (0,0,z), .056, .009, iron)

bench = family('Bench')
for x in (-.12,.12):
    box(bench, 'Leg', (x,0,.045), (.035,.065,.09), wood)
for y in (-.035,.035):
    box(bench, 'Seat plank', (0,y,.10), (.32,.06,.025), light)

planter = family('Flower box')
box(planter, 'Planter', (0,0,.035), (.23,.09,.07), wood)
for i in range(5):
    x = -.085+i*.043
    cylinder(planter, 'Stem', (x,0,.09), .009,.06,leaf)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=.018,
        location=(x,0,.125+.008*math.sin(i*2)))
    finish(bpy.context.object, 'Bloom', flower, planter)

bpy.ops.object.select_all(action='DESELECT')
bpy.context.scene['asset_family'] = 'HexLand settlement details'
bpy.context.scene['provenance'] = 'Original procedural geometry'
path = root / 'assets/blender/hexland-settlement-details.blend'
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(path))

# Export each reusable component at its local origin for future scene assembly.
export_dir = root / 'apps/web/public/assets/buildings/settlement-details'
export_dir.mkdir(parents=True, exist_ok=True)
for col in (crate, barrel, bench, planter):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in col.objects:
        obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(export_dir / (col.name.lower().replace(' ','-')+'.glb')),
        export_format='GLB', use_selection=True, export_apply=True)
