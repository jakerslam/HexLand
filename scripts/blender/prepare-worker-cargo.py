"""Original HexLand miniature cargo props, grouped by resource for runtime reuse."""
import bpy, math, random
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[2]
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
rng=random.Random(1729)
def mat(name,c):
    m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=.94
    return m
bark=mat('Bark',(.23,.10,.035));cut=mat('Cut wood',(.57,.34,.13))
clay=mat('Terracotta',(.53,.18,.065));clay2=mat('Fired clay',(.69,.27,.09))
stone=mat('Iron ore',(.19,.23,.24));vein=mat('Mineral',(.40,.42,.37))
grain=mat('Golden grain',(.74,.49,.09));rope=mat('Twine',(.35,.19,.06))
wool=mat('Wool',(.78,.72,.56));water=mat('Cask hoops',(.19,.23,.24))
def finish(o,name,m,parent):
    o.name=name;o.data.materials.append(m);o.parent=parent;return o
def box(name,loc,scale,m,p):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.scale=scale;return finish(o,name,m,p)
def sphere(name,loc,scale,m,p,ico=False):
    if ico:bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,location=loc)
    else:bpy.ops.mesh.primitive_uv_sphere_add(segments=8,ring_count=4,location=loc)
    o=bpy.context.object;o.scale=scale;return finish(o,name,m,p)
def cylinder(name,loc,r,depth,m,p,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=8,radius=r,depth=depth,location=loc,rotation=rot)
    return finish(bpy.context.object,name,m,p)
def root_group(name):
    o=bpy.data.objects.new('Cargo_'+name,None);bpy.context.collection.objects.link(o);return o
p=root_group('wood')
for y,z in [(-.16,.13),(.16,.13),(0,.39)]:
    cylinder('Log',(0,y,z),.14,.85,bark,p,(0,math.pi/2,0))
    cylinder('End',(.43,y,z),.12,.015,cut,p,(0,math.pi/2,0))
p=root_group('brick')
for row in range(3):
    for col in range(2):
        o=box('Brick',((col-.5)*.38+(row%2)*.05,0,.09+row*.18),(.36,.52,.17),clay if (row+col)%2 else clay2,p)
        bevel=o.modifiers.new('Soft edges','BEVEL');bevel.width=.035;bevel.segments=1
p=root_group('ore')
for i in range(7):
    sphere('Ore chunk',(rng.uniform(-.3,.3),rng.uniform(-.23,.23),.15+(i//4)*.19),(.21,.18,.19),stone if i%3 else vein,p,True)
p=root_group('wheat')
for i in range(9):
    x=(i-4)*.065;y=rng.uniform(-.12,.12)
    o=cylinder('Stem',(x*.6,y,.32),.018,.64,grain,p)
    o.rotation_euler.y=-x*.5
    sphere('Ear',(x,y,.66+rng.uniform(-.05,.05)),(.065,.055,.16),grain,p,True)
cylinder('Tie',(0,0,.23),.15,.075,rope,p)
p=root_group('wool')
for x,y,z in [(-.15,0,.18),(.15,0,.18),(0,.12,.34),(0,-.12,.34)]:
    sphere('Fleece',(x,y,z),(.23,.21,.19),wool,p,True)
p=root_group('water')
cylinder('Cask',(0,0,.32),.27,.62,bark,p)
for z in (.12,.5):cylinder('Hoop',(0,0,z),.28,.055,water,p)
# Keep named resource roots, join each resource by material to reduce draw calls.
for parent in [o for o in bpy.context.scene.objects if o.type=='EMPTY']:
    for material in [bark,cut,clay,clay2,stone,vein,grain,rope,wool,water]:
        objects=[o for o in parent.children if o.type=='MESH' and o.data.materials and o.data.materials[0]==material]
        if not objects:continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in objects:o.select_set(True)
        bpy.context.view_layer.objects.active=objects[0]
        bpy.ops.object.convert(target='MESH')
        bpy.ops.object.join()
        bpy.context.object.name=parent.name+'_'+material.name
bpy.ops.object.select_all(action='SELECT')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets/blender/hexland-worker-cargo.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'apps/web/public/assets/environment/worker-cargo.glb'),export_format='GLB',use_selection=True,export_apply=True)
