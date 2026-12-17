"""Adapt HexLand's original articulated worker and horse into civilian/faction variants."""
import bpy,math
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[2]
out=root/'apps/web/public/assets/cities-knights/models'
src=root/'assets/blender/cities-knights'
def material(name,c,metal=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1)
 p.inputs['Roughness'].default_value=.78;p.inputs['Metallic'].default_value=metal;return m
def box(name,loc,dim,mat):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object
 o.name=name;o.scale=dim;o.data.materials.append(mat)
 bevel=o.modifiers.new('Soft edges','BEVEL');bevel.width=.08;bevel.segments=2
 return o
def cone(name,loc,r1,r2,h,mat):
 bpy.ops.mesh.primitive_cone_add(vertices=14,radius1=r1,radius2=r2,depth=h,location=loc)
 o=bpy.context.object;o.name=name;o.data.materials.append(mat);return o
def parent(o,p):
 bpy.context.view_layer.update();o.parent=p;o.matrix_parent_inverse=p.matrix_world.inverted()
def save(name,animated=False):
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(src/(name+'.blend')))
 bpy.ops.object.select_all(action='SELECT')
 opts={'filepath':str(out/(name+'.glb')),'export_format':'GLB','use_selection':True,'export_yup':True}
 if animated:opts.update(export_animations=True,export_animation_mode='SCENE')
 bpy.ops.export_scene.gltf(**opts)
for name in ['barbarian-warrior','barbarian-guard','barbarian-veteran','barbarian-leader','barbarian-crew','merchant-traveler']:
 bpy.ops.wm.open_mainfile(filepath=str(root/'assets/blender/hexland-worker.blend'))
 body=bpy.data.objects['Worker_Body']
 leather=material('Travel leather',(.23,.10,.045))
 wool=material('Faction woven wool',(.32,.09,.055) if name.startswith('barbarian') else (.12,.31,.25))
 brass=material('Brass fittings',(.62,.37,.12),.55)
 fur=material('Soft fur collar',(.48,.32,.18))
 for obj in body.data.materials:
  if 'Ochre linen' in obj.name:
   obj.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*wool.diffuse_color[:3],1)
 if name=='merchant-traveler':
  parent(box('Leather satchel',(-.25,-.18,1.04),(.22,.20,.29),leather),body)
  parent(cone('Coin purse',(.03,-.28,.88),.12,.07,.18,brass),body)
  parent(box('Rolled parchment',(-.28,.11,1.08),(.15,.17,.44),fur),body)
 else:
  parent(cone('Woven mantle',(0,0,1.36),.31,.23,.13,fur),body)
  parent(box('Leather vest',(.19,0,1.15),(.10,.36,.40),leather),body)
  if name in ['barbarian-guard','barbarian-veteran','barbarian-leader']:
   disk=cone('Heraldic round shield',(-.28,0,1.18),.29,.29,.065,wool)
   disk.rotation_euler.y=math.pi/2;parent(disk,body)
   boss=cone('Shield boss',(-.33,0,1.18),.09,.055,.06,brass);boss.rotation_euler.y=math.pi/2;parent(boss,body)
  if name in ['barbarian-veteran','barbarian-leader']:
   parent(cone('Decorated cap',(0,0,1.87),.25,.12,.20,brass),body)
  if name=='barbarian-leader':
   parent(box('Ceremonial mantle',(-.24,0,1.18),(.09,.48,.50),wool),body)
 # Rigid limb pivots are shared with the existing worker model.
 for part,sign in [('Leg_Left',1),('Leg_Right',-1),('Arm_Left',-1),('Arm_Right',1)]:
  o=bpy.data.objects[part]
  for frame in range(1,33):
   o.rotation_euler.y=sign*math.sin((frame-1)*math.tau/32)*(.20 if 'Leg' in part else .12)
   o.keyframe_insert(data_path='rotation_euler',frame=frame)
 bpy.context.scene.frame_set(1);bpy.context.scene.frame_end=32
 save(name,True)
# Cargo is parented to the existing horse body bone for gait compatibility.
bpy.ops.wm.open_mainfile(filepath=str(root/'assets/blender/cavalry/hexland-horse.blend'))
rig=next(o for o in bpy.data.objects if o.type=='ARMATURE')
leather=material('Pack leather',(.22,.09,.04))
cloth=material('Merchant blanket',(.14,.33,.23))
wood=material('Pack timber',(.32,.16,.06))
def bind(o):
 g=o.vertex_groups.new(name='Body');g.add(list(range(len(o.data.vertices))),1,'REPLACE')
 mod=o.modifiers.new('Horse body attachment','ARMATURE');mod.object=rig;o.parent=rig
bind(box('Cargo blanket',(0,.02,1.72),(.82,.83,.09),cloth))
for side in [-1,1]:
 bind(box('Saddlebag',(side*.38,.10,1.51),(.20,.48,.36),leather))
 bind(box('Cargo crate',(side*.34,.08,1.79),(.23,.37,.25),wood))
bpy.ops.mesh.primitive_cone_add(vertices=12,radius1=.13,radius2=.13,depth=.70,location=(0,.34,1.83))
roll=bpy.context.object;roll.name='Rolled textiles';roll.rotation_euler.y=math.pi/2;roll.data.materials.append(cloth);bind(roll)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(src/'merchant-packhorse.blend'))
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True)
for o in rig.children:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(out/'merchant-packhorse.glb'),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_skins=True,export_yup=True)
