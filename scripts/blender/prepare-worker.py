"""Author an original, articulated miniature worker for HexLand."""
import bpy, math
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[2]
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
def material(name, color):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*color,1)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Roughness'].default_value=.94
    return m
linen=material('Ochre linen',(.54,.29,.08))
leather=material('Leather',(.19,.075,.027))
skin=material('Skin',(.65,.34,.17))
hair=material('Hair',(.12,.065,.025))
trousers=material('Indigo wool',(.10,.18,.24))
metal=material('Brass',(.55,.34,.10))
parts=[]
def sphere(name,location,scale,mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,location=location)
    o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(mat)
    for p in o.data.polygons:p.use_smooth=True
    parts.append(o);return o
def cone(name,loc,r1,r2,depth,mat):
    bpy.ops.mesh.primitive_cone_add(vertices=16,radius1=r1,radius2=r2,depth=depth,location=loc)
    o=bpy.context.object;o.name=name;o.data.materials.append(mat);parts.append(o);return o
def box(name,loc,scale,mat):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
    o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(mat);parts.append(o);return o
def join(name,objects):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:o.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    bpy.ops.object.join()
    o=bpy.context.object;o.name=name
    bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
    return o
start=len(parts)
cone('Tunic',(0,0,1.08),.29,.22,.67,linen)
cone('Belt',(0,0,.89),.29,.28,.09,leather)
box('Buckle',(.277,0,.89),(.055,.11,.08),metal)
sphere('Head',(.015,0,1.59),(.22,.20,.24),skin)
sphere('Nose',(.21,0,1.59),(.065,.060,.070),skin)
sphere('Chin',(.085,0,1.43),(.12,.13,.09),skin)
sphere('Hair',(-.09,0,1.69),(.17,.205,.17),hair)
cone('Hat brim',(0,0,1.79),.31,.31,.05,leather)
cone('Hat crown',(0,0,1.87),.22,.16,.16,linen)
join('Worker_Body',parts[start:])
for side,label in [(-1,'Right'),(1,'Left')]:
    start=len(parts);y=side*.17
    cone('Leg',(0,y,.51),.095,.105,.49,trousers)
    sphere('Boot',(.055,y,.145),(.19,.105,.115),leather)
    sphere('Boot sole',(.065,y,.065),(.195,.11,.045),leather)
    cone('Boot shaft',(0,y,.23),.105,.102,.18,leather)
    leg=join('Leg_'+label,parts[start:])
    # Object origin is moved to the hip for runtime articulation.
    pivot=Vector((0,y,.78));matrix=leg.matrix_world.copy()
    leg.data.transform(matrix);leg.location=pivot
    from mathutils import Matrix
    leg.data.transform(Matrix.Translation(-pivot))
    start=len(parts);y=side*.29
    cone('Sleeve',(0,y,1.18),.10,.12,.38,linen)
    sphere('Shoulder',(0,y,1.34),(.115,.11,.13),linen)
    cone('Rolled cuff',(0,y,1.01),.108,.108,.065,linen)
    sphere('Hand',(.025,y,.95),(.10,.10,.13),skin)
    arm=join('Arm_'+label,parts[start:])
    pivot=Vector((0,y,1.38));matrix=arm.matrix_world.copy()
    arm.data.transform(matrix);arm.location=pivot
    arm.data.transform(Matrix.Translation(-pivot))
bpy.ops.object.select_all(action='SELECT')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets/blender/hexland-worker.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'apps/web/public/assets/environment/worker.glb'),export_format='GLB',use_selection=True,export_apply=True)
