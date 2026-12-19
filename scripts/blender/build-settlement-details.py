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

# Additional reusable props, each in its own editable collection at the origin.
extras = []
def prop(name):
    col = family(name)
    extras.append(col)
    return col

def oval(col, name, pos, scale, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, location=pos)
    obj = bpy.context.object
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(obj, name, mat, col)

canvas = material('Warm woven canvas', (.55,.43,.26))
clay = material('Glazed terracotta', (.38,.16,.075), .48)
metal = material('Brass fittings', (.55,.34,.10), .45, .5)

basket = prop('Basket')
for z, r in ((.012,.035),(.035,.045),(.06,.05)):
    cylinder(basket, 'Woven wicker band', (0,0,z), r,.022,light)
cylinder(basket, 'Rim', (0,0,.073), .053,.009,wood)

firewood = prop('Firewood stack')
for row in range(3):
    for i in range(4-row):
        cylinder(firewood, 'Split log', ((i-(3-row)/2)*.043,0,.022+row*.038),
                 .022,.15,wood,(math.pi/2,0,0))
        cylinder(firewood, 'Cut end', ((i-(3-row)/2)*.043,-.077,.022+row*.038),
                 .018,.003,light,(math.pi/2,0,0))

for name, mat in (('Wooden fence',wood),('Stone fence',iron)):
    fence = prop(name)
    if name == 'Wooden fence':
        for x in (-.15,0,.15):
            box(fence,'Fence post',(x,0,.08),(.028,.028,.16),wood)
        for z in (.055,.115):
            box(fence,'Rail',(0,0,z),(.33,.018,.025),light)
    else:
        for row in range(3):
            for i in range(5):
                box(fence,'Masonry',((i-2)*.064+(row%2)*.016,0,.022+row*.043),
                    (.062,.065,.042),mat)

lantern = prop('Lantern')
box(lantern,'Post',(0,0,.12),(.018,.018,.24),wood)
box(lantern,'Housing',(0,0,.235),(.048,.048,.06),metal)
box(lantern,'Hood',(0,0,.27),(.06,.06,.014),iron)

trough = prop('Water trough')
for x in (-.12,.12):
    box(trough,'Leg',(x,0,.035),(.025,.09,.07),wood)
box(trough,'Floor',(0,0,.065),(.30,.11,.025),wood)
for y in (-.052,.052):
    box(trough,'Side',(0,y,.093),(.30,.018,.06),light)
for x in (-.145,.145):
    box(trough,'End',(x,0,.093),(.018,.11,.06),wood)

stall = prop('Market stall')
for x in (-.15,.15):
    for y in (-.08,.08):
        box(stall,'Post',(x,y,.12),(.018,.018,.24),wood)
box(stall,'Counter',(0,0,.10),(.33,.18,.025),light)
box(stall,'Canvas awning',(0,0,.25),(.37,.23,.018),canvas)

rack = prop('Tool rack')
for x in (-.11,.11):
    box(rack,'Upright',(x,0,.105),(.022,.025,.21),wood)
for z in (.07,.17):
    box(rack,'Crossbar',(0,0,z),(.25,.018,.022),light)
for x in (-.065,0,.065):
    box(rack,'Handle',(x,-.025,.12),(.012,.012,.16),wood)
    box(rack,'Tool head',(x,-.025,.19),(.045,.018,.026),iron)

garden = prop('Kitchen garden')
box(garden,'Bed',(0,0,.018),(.24,.18,.036),wood)
for x in (-.075,0,.075):
    for y in (-.05,.05):
        oval(garden,'Leaf cluster',(x,y,.055),(.033,.029,.028),leaf)

line = prop('Clothesline')
for x in (-.17,.17):
    box(line,'Post',(x,0,.12),(.018,.018,.24),wood)
box(line,'Cord',(0,0,.215),(.34,.006,.006),light)
for x in (-.09,0,.09):
    box(line,'Linen',(x,0,.17),(.065,.008,.085),canvas)

hay = prop('Hay bale')
oval(hay,'Straw bundle',(0,0,.06),(.09,.065,.06),light)
for x in (-.045,.045):
    box(hay,'Binding',(x,0,.09),(.008,.11,.045),wood)

timber = prop('Timber pile')
for row in range(3):
    for i in range(3-row):
        cylinder(timber,'Stacked timber',((i-(2-row)/2)*.046,0,.024+row*.04),
                 .024,.26,wood,(math.pi/2,0,0))

pots = prop('Ceramic containers')
for x, size in ((-.045,1),( .04,.75)):
    oval(pots,'Vessel',(x,0,.043*size),(.034*size,.034*size,.043*size),clay)
    cylinder(pots,'Neck',(x,0,.081*size),.019*size,.025*size,clay)

sacks = prop('Supply sacks')
for x,y,sz in ((-.04,0,1),(.04,.025,.85)):
    oval(sacks,'Filled sack',(x,y,.046*sz),(.045*sz,.037*sz,.046*sz),canvas)
    cylinder(sacks,'Tied neck',(x,y,.09*sz),.015*sz,.017*sz,wood)

well = prop('Village well')
cylinder(well,'Stone base',(0,0,.045),.08,.09,iron)
for x in (-.075,.075):
    box(well,'Roof support',(x,0,.15),(.018,.018,.22),wood)
box(well,'Roof',(0,0,.26),(.21,.17,.035),wood)

sign = prop('Way sign')
box(sign,'Post',(0,0,.11),(.018,.018,.22),wood)
box(sign,'Board',(0,-.01,.19),(.14,.018,.056),light)

cart = prop('Handcart')
box(cart,'Bed',(0,0,.09),(.16,.12,.025),wood)
for y in (-.055,.055):
    cylinder(cart,'Wheel',(0,y,.048),.048,.016,light,(math.pi/2,0,0))
    box(cart,'Handle',(.12,y,.085),(.17,.014,.014),wood)

bpy.ops.object.select_all(action='DESELECT')
bpy.context.scene['asset_family'] = 'HexLand settlement details'
bpy.context.scene['provenance'] = 'Original procedural geometry'
path = root / 'assets/blender/hexland-settlement-details.blend'
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(path))

# Export each reusable component at its local origin for future scene assembly.
export_dir = root / 'apps/web/public/assets/buildings/settlement-details'
export_dir.mkdir(parents=True, exist_ok=True)
for col in [crate, barrel, bench, planter, *extras]:
    bpy.ops.object.select_all(action='DESELECT')
    for obj in col.objects:
        obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(export_dir / (col.name.lower().replace(' ','-')+'.glb')),
        export_format='GLB', use_selection=True, export_apply=True)
