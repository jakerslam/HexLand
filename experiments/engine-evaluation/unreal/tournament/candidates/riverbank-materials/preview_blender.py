"""Render a material-only diagnostic on the exact bridge's seed-123 mesh.
Run Blender headless: --python preview_blender.py -- SESSION_JSON MAP_DIR OUT_DIR
This is not Unreal or a native before/after comparison.
"""
import bpy
import json
import sys
from mathutils import Vector
from pathlib import Path

args = sys.argv[sys.argv.index('--')+1:]
session, maps, out = map(Path, args[:3])
out.mkdir(parents=True, exist_ok=True)
root = Path(__file__).resolve().parent
data = json.loads(session.read_text())
assert data['seed'] == 123 and len(data['rivers']) == 2
bpy.ops.wm.read_factory_settings(use_empty=True)

def solid(name, rgb, rough=0.9):
    m=bpy.data.materials.new(name); m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=(*rgb,1)
    b.inputs['Roughness'].default_value=rough
    return m

def position(p):
    return (p[0]*10,-p[1]*10,p[2]*10)  # 1 bridge unit = 10 m

def mesh(name, vertices, tris, material, pigments=None):
    me=bpy.data.meshes.new(name)
    # UE Y flips; reverse clockwise triangles for Blender's face convention.
    me.from_pydata([position(v) for v in vertices],[],[(a,c,b) for a,b,c in tris]); me.update()
    ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob); me.materials.append(material)
    uv=me.uv_layers.new(name='UVMap')
    for loop in me.loops:
        v=vertices[loop.vertex_index]
        uv.data[loop.index].uv=(v[0],-v[1])
    if pigments and len(pigments)==len(vertices):
        colors=me.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
        for i,c in enumerate(pigments): colors.data[i].color=tuple(c[:3])+(1,)
    for f in me.polygons: f.use_smooth=True
    return ob

terrain_mat=solid('Existing terrain pigments diagnostic',(.13,.15,.07))
nt=terrain_mat.node_tree
attr=nt.nodes.new('ShaderNodeVertexColor'); attr.layer_name='Pigment'
nt.links.new(attr.outputs['Color'],nt.nodes.get('Principled BSDF').inputs['Base Color'])
fallback=solid('Uncolored terrain diagnostic',(.18,.15,.09))
for tile in data['terrain']:
    pigment=tile.get('pigments')
    mesh(tile['id'],tile['vertices'],tile['triangles'],terrain_mat if pigment and len(pigment)==len(tile['vertices']) else fallback,pigment)
water=solid('Plain water proxy (not native shader)',(.035,.19,.23),.26)
clay=solid('Flat clay proxy (not native shader)',(.29,.11,.045))
banks=[]
for i,r in enumerate(data['rivers']):
    mesh('Water'+str(i),r['vertices'],r['water'],water)
    banks.append(mesh('Banks'+str(i),r['vertices'],r['banks'],clay))

def pbr(identifier):
    spec=json.loads((root/(identifier+'.json')).read_text())
    m=solid(identifier,spec['tint_linear'])
    nt=m.node_tree;n=nt.nodes;b=n.get('Principled BSDF');l=nt.links
    coord=n.new('ShaderNodeTexCoord')
    mult=n.new('ShaderNodeVectorMath');mult.operation='SCALE';mult.inputs['Scale'].default_value=10/spec['repeat_m'];l.new(coord.outputs['UV'],mult.inputs[0])
    def tex(key, space):
        t=n.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(maps/identifier/spec['maps'][key]['file']),check_existing=True);t.image.colorspace_settings.name=space;l.new(mult.outputs['Vector'],t.inputs['Vector']);return t
    mix=n.new('ShaderNodeMixRGB');mix.blend_type='MIX';mix.inputs[0].default_value=spec['texture_influence'];mix.inputs[1].default_value=(*spec['tint_linear'],1)
    l.new(tex('BaseColor','sRGB').outputs['Color'],mix.inputs[2]);l.new(mix.outputs['Color'],b.inputs['Base Color'])
    normal=n.new('ShaderNodeNormalMap');normal.inputs['Strength'].default_value=1
    l.new(tex('NormalGL','Non-Color').outputs['Color'],normal.inputs['Color']);l.new(normal.outputs['Normal'],b.inputs['Normal'])
    l.new(tex('Roughness','Non-Color').outputs['Color'],b.inputs['Roughness'])
    return m

scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=False
scene.render.resolution_x=960;scene.render.resolution_y=600;scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new('Studio sky');scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.32,.43,.54,1)
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.45
bpy.ops.object.light_add(type='SUN',location=(0,0,50))
sun=bpy.context.object;sun.rotation_euler=(.55,-.55,-.35);sun.data.energy=2.5;sun.data.angle=.12
scene.view_settings.view_transform='AgX'
bpy.ops.object.camera_add()
cam=bpy.context.object;scene.camera=cam;cam.data.lens=33;cam.data.clip_end=200
# Locked lower-course location, near the existing seed-123 river (0, row 90).
# Camera is set 3m above nearest sampled ground; it is not a gameplay camera.
x,y=-19.5,-1.5
hit,loc,_,_,_,_=scene.ray_cast(bpy.context.evaluated_depsgraph_get(),Vector((x,y,60)),Vector((0,0,-1)))
z=(loc.z if hit else 1.5)+3.0
cam.location=(x,y,z);target=Vector((-13.6,-6.4,1.25))
cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
print('BLENDER_CAMERA',tuple(cam.location),tuple(cam.rotation_euler),flush=True)
candidates=[('clay_proxy',clay),('river_small_rocks',pbr('river_small_rocks')),('brown_mud_rocks_01',pbr('brown_mud_rocks_01'))]
if len(args)>3:
    candidates=[x for x in candidates if x[0]==args[3]]
    assert candidates, args[3]
for name,mat in candidates:
    for obj in banks: obj.data.materials[0]=mat
    scene.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True)
