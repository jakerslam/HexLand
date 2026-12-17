"""Original modular wreckage for HexLand. Each module is centered at its waterline."""
import bpy, math
from pathlib import Path
root=Path(__file__).resolve().parents[2]
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def material(n,c):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True
 m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*c,1)
 return m
wood=material('Wreckage | weathered oak',(.29,.14,.058))
cut=material('Wreckage | exposed wood',(.53,.31,.13))
iron=material('Wreckage | iron hoops',(.095,.11,.115))
cloth=material('Wreckage | canvas',(.72,.64,.45))
rope=material('Wreckage | rope',(.30,.21,.11))
parts=[]
def finish(o,m):
 o.data.materials.clear();o.data.materials.append(m);parts.append(o)
def box(loc,scale,m,rot=(0,0,0)):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object
 o.scale=scale;o.rotation_euler=rot
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 mod=o.modifiers.new('Worn edges','BEVEL');mod.width=.009;mod.segments=2
 bpy.ops.object.modifier_apply(modifier=mod.name);finish(o,m)
def join(name):
 bpy.ops.object.select_all(action='DESELECT')
 for o in parts:o.select_set(True)
 bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join()
 o=parts[0];o.name=name
 bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY',center='MEDIAN')
 o.location=(0,0,0);parts.clear()
# Staggered broken ends and lighter splinters.
box((0,0,0),(.32,.065,.035),wood)
for i in range(3):box((.15+i*.012,-.022+i*.022,.002),(.07,.013,.023),cut,(0,0,(i-1)*.08))
join('Wreck_Plank')
for i in range(4):box((i*.055-.08,0,i*i*.008),(.052,.30,.025),wood)
box((0,-.10,.045),(.24,.035,.035),cut);join('Wreck_Hull')
for i in range(3):box((i*.075-.075,0,.045),(.024,.025,.12),wood)
box((0,0,.10),(.23,.032,.025),wood);join('Wreck_Railing')
bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,location=(0,0,0));o=bpy.context.object
for v in o.data.vertices:
 v.co.x*=.085;v.co.y*=.085;v.co.z*=.14
finish(o,wood)
for z in [-.085,.085]:
 bpy.ops.mesh.primitive_torus_add(major_radius=.072,minor_radius=.012,major_segments=16,minor_segments=6,location=(0,0,z))
 finish(bpy.context.object,iron)
join('Wreck_Barrel')
box((0,0,0),(.18,.18,.18),wood)
for z in [-.075,.075]:
 box((0,-.095,z),(.19,.018,.025),cut)
 box((0,.095,z),(.19,.018,.025),cut)
join('Wreck_Crate')
box((0,0,0),(.055,.38,.055),wood)
box((.018,.17,0),(.025,.09,.025),cut,(0,0,.2));join('Wreck_Mast')
# Folded canvas with uneven edges.
verts=[];faces=[]
for j in range(7):
 for i in range(9):
  u=i/8;v=j/6
  verts.append(((u-.5)*.28,(v-.5)*.22,.025*math.sin(u*13+v*3)+.01*math.cos(v*9)))
  if i<8 and j<6:
   k=j*9+i;faces.extend([(k,k+1,k+9),(k+1,k+10,k+9)])
mesh=bpy.data.meshes.new('Canvas');mesh.from_pydata(verts,[],faces);mesh.update()
o=bpy.data.objects.new('Canvas',mesh);bpy.context.collection.objects.link(o);finish(o,cloth);join('Wreck_Canvas')
for radius in [.045,.062,.079]:
 bpy.ops.mesh.primitive_torus_add(major_radius=radius,minor_radius=.008,major_segments=20,minor_segments=6)
 finish(bpy.context.object,rope)
join('Wreck_Rope')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets/blender/naval/hexland-wreckage.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'apps/web/public/assets/naval/wreckage.glb'),export_format='GLB',export_animations=False)
