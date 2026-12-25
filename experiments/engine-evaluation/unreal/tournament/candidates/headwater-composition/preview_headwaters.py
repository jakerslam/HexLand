"""Locked Blender preview of exported geometry, not Unreal footage.
blender -b -t 6 --python preview_headwaters.py -- SESSION_JSON OUTPUT_DIR TAG
"""
import bpy, json, sys
from mathutils import Vector
from pathlib import Path
session, out, tag = sys.argv[sys.argv.index('--')+1:]
out=Path(out)
out.mkdir(parents=True, exist_ok=True)
data=json.loads(Path(session).read_text())
assert data['seed']==123 and len(data['rivers'])==2
bpy.ops.wm.read_factory_settings(use_empty=True)
def solid(name, rgb, rough=.9):
    material=bpy.data.materials.new(name);material.use_nodes=True
    bsdf=material.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs['Base Color'].default_value=(*rgb,1);bsdf.inputs['Roughness'].default_value=rough
    return material
def position(v):
    return (v[0]*10,-v[1]*10,v[2]*10)
def mesh(name, vertices, triangles, material, colors=None, normals=None):
    me=bpy.data.meshes.new(name)
    me.from_pydata([position(v) for v in vertices],[],[(a,c,b) for a,b,c in triangles]);me.update()
    ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);me.materials.append(material)
    if colors and len(colors)==len(vertices):
        attr=me.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
        for i,c in enumerate(colors):attr.data[i].color=tuple(c[:3])+(1,)
    for f in me.polygons:f.use_smooth=True
    if normals and len(normals)==len(vertices):
        me.normals_split_custom_set_from_vertices([(n[0],-n[1],n[2]) for n in normals])
    return ob
terrain=solid('Actual exported terrain pigments',(.13,.15,.07))
node=terrain.node_tree.nodes.new('ShaderNodeVertexColor');node.layer_name='Pigment'
terrain.node_tree.links.new(node.outputs['Color'], terrain.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
fallback=solid('Terrain fallback proxy',(.18,.15,.09))
for t in data['terrain']:
    mesh(t['id'],t['vertices'],t['triangles'],terrain if t.get('pigments') else fallback,t.get('pigments'),t.get('normals'))
# Geometry-only comparison, deliberately omit asset models, game markers, crop/trees.
# Muted clay/stone and blue-green proxies are identical in the two Blender renders.
water=solid('Water proxy',(.035,.19,.23),.30)
bank=solid('Muted bank proxy',(.19,.145,.09))
for i,r in enumerate(data['rivers']):
    mesh(f'Water {i}',r['vertices'],r['water'],water)
    mesh(f'Bank {i}',r['vertices'],r['banks'],bank)
for key in ('shoreLand','shoreline'):
    s=data.get(key)
    if s:
        inds=s['indices']; faces=[inds[i:i+3] for i in range(0,len(inds),3)] if isinstance(inds[0],int) else inds
        mesh(key,s['vertices'],faces,terrain,s['colors'])
sea=solid('Ocean proxy',(.025,.105,.14),.45)
bpy.ops.mesh.primitive_plane_add(size=450,location=(0,0,-1.9));bpy.context.object.data.materials.append(sea)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=20;scene.cycles.use_denoising=False
scene.render.resolution_x=1200;scene.render.resolution_y=800;scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new('Studio sky');scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.32,.43,.54,1)
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.45
bpy.ops.object.light_add(type='SUN',location=(0,0,50))
sun=bpy.context.object;sun.rotation_euler=(.55,-.55,-.35);sun.data.energy=2.5;sun.data.angle=.12
scene.view_settings.view_transform='AgX'
bpy.ops.object.camera_add();cam=bpy.context.object;scene.camera=cam;cam.data.type='ORTHO';cam.data.clip_end=400
for view,location,target,scale in (
    ('island',(0,-115,135),(0,0,0),126),
    ('headwaters',(8,-70,105),(0,16,3),63),
):
    cam.location=location;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=scale
    print('LOCKED CAMERA',view,location,target,scale,flush=True)
    scene.render.filepath=str(out/f'{tag}-{view}.png');bpy.ops.render.render(write_still=True)
