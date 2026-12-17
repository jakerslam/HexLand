"""Build the original HexLand horse master, rig and runtime GLB.
Run Blender in background with --python scripts/blender/build-cavalry-horse.py.
Blender axes: Z up, forward -Y, anatomical left +X.
"""
import bpy, math
from mathutils import Vector
from pathlib import Path

root=Path(__file__).resolve().parents[2]
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene

def material(name,color,rough=.72):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Roughness'].default_value=rough
 return m
coat=material('Horse | chestnut',(.34,.115,.045))
mane=material('Horse | dark mane',(.075,.029,.018))
hoof=material('Horse | horn',(.085,.065,.052))
eye=material('Horse | eyes',(.024,.014,.009),.22)
mark=material('Horse | cream markings',(.75,.54,.32))
nodes=coat.node_tree.nodes;links=coat.node_tree.links
noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=5
noise.inputs['Detail'].default_value=3
ramp=nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].color=(.23,.064,.025,1)
ramp.color_ramp.elements[1].color=(.42,.16,.058,1)
links.new(noise.outputs['Fac'],ramp.inputs['Fac'])
links.new(ramp.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])

def finish(obj,name,mat):
 obj.name=name;obj.data.materials.clear();obj.data.materials.append(mat)
 for poly in obj.data.polygons:poly.use_smooth=True
 return obj

def oval(name,loc,scale,mat,tilt=0):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,location=loc)
 obj=bpy.context.object
 for v in obj.data.vertices:
  v.co.x*=scale[0];v.co.y*=scale[1];v.co.z*=scale[2]
 obj.rotation_euler.x=tilt
 bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
 return finish(obj,name,mat)

def join_sculpt(parts,name,mat,voxel=.045):
 bpy.ops.object.select_all(action='DESELECT')
 for obj in parts:obj.select_set(True)
 bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join()
 obj=parts[0]
 bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
 obj.data.remesh_voxel_size=voxel
 bpy.ops.object.voxel_remesh()
 mod=obj.modifiers.new('Sculpt smoothing','SMOOTH');mod.factor=1.2;mod.iterations=4
 bpy.ops.object.modifier_apply(modifier=mod.name)
 return finish(obj,name,mat)

body=join_sculpt([
 oval('Barrel',(0,.03,1.43),(.37,.77,.46),coat),
 oval('Chest',(0,-.49,1.45),(.34,.39,.49),coat),
 oval('Haunch',(0,.53,1.48),(.39,.41,.48),coat),
 oval('Neck',(0,-.69,1.78),(.23,.30,.53),coat,.48),
 oval('Poll',(0,-.96,2.04),(.215,.29,.26),coat),
 oval('Face',(0,-1.16,1.95),(.18,.32,.20),coat,.38),
 oval('Muzzle',(0,-1.37,1.85),(.19,.19,.16),coat)
],'Horse_Master_Body',coat)
parts=[(body,'Body')]

for side in [-1,1]:
 parts.append((oval('Eye',(side*.185,-1.09,2.06),(.039,.052,.045),eye),'Head'))
 parts.append((oval('Nostril',(side*.145,-1.49,1.89),(.026,.033,.023),mane),'Head'))
 parts.append((oval('Ear',(side*.115,-.94,2.29),(.066,.085,.19),coat,-.18),'Head'))
 parts.append((oval('Inner ear',(side*.115,-1.003,2.31),(.039,.035,.12),mane,-.18),'Head'))
for i in range(9):
 t=i/8
 parts.append((oval('Mane lock',(0,-.48-.44*t,1.91+.35*t),(.10,.12,.18),mane,-.35),'Neck'))
parts.append((oval('Tail root',(0,.88,1.49),(.115,.24,.14),mane,-.4),'Tail'))
parts.append((oval('Tail plume',(0,1.13,1.17),(.16,.19,.40),mane,.35),'Tail'))
parts.append((oval('Tail tip',(0,1.22,.88),(.10,.14,.23),mane,.32),'Tail'))
legs=[]
for side in [-1,1]:
 for front in [True,False]:
  label=('Front' if front else 'Hind')+('.L' if side==1 else '.R')
  x=side*.235;y=-.48 if front else .52
  knee_y=y+(.025 if front else -.13)
  ankle_y=knee_y+(-.02 if front else .10)
  upper=oval(label+'_upper',(x,(y+knee_y)/2,1.03),(.14 if front else .18,.17,.37),coat)
  lower=oval(label+'_cannon',(x,(knee_y+ankle_y)/2,.49),(.078,.09,.32),coat)
  joint=oval(label+'_joint',(x,knee_y,.78),(.095,.105,.14),coat)
  foot=oval(label+'_hoof',(x,ankle_y-.035,.13),(.104,.16,.14),hoof)
  parts.extend([(upper,label+'_Upper'),(joint,label+'_Upper'),(lower,label+'_Lower'),(foot,label+'_Hoof')])
  legs.append((label,x,y,knee_y,ankle_y))
# Fuse the muscle masses into a single continuous skin at the shoulders and hips.
muscle=[obj for obj,b in parts if obj==body or b.endswith('_Upper') or b.endswith('_Lower')]
body=join_sculpt(muscle,'Horse_Master_Body',coat,.032)
parts=[(obj,b) for obj,b in parts if obj not in muscle]+[(body,'Body')]
# Seat facial details on the sculpted surface.
bpy.context.view_layer.update()
inverse=body.matrix_world.inverted()
for obj,b in parts:
 if obj.name.startswith(('Eye','Nostril')):
  side=1 if obj.location.x>0 else -1
  origin=inverse@Vector((side*2,obj.location.y,obj.location.z))
  direction=(inverse.to_3x3()@Vector((-side,0,0))).normalized()
  hit,point,normal,_=body.ray_cast(origin,direction)
  if hit:
   surface=body.matrix_world@point
   obj.location.x=surface.x
   for v in obj.data.vertices:v.co.x*=.32
# A flush, tapered marking projected onto the forehead.
vertices=[];faces=[]
for row in range(17):
 t=row/16;y=-1.09-t*.37
 width=.045*math.sin(math.pi*t)**.7
 for col in range(3):
  x=(col-1)*width
  origin=inverse@Vector((x,y,3))
  hit,point,normal,_=body.ray_cast(origin,(inverse.to_3x3()@Vector((0,0,-1))).normalized())
  z=(body.matrix_world@point).z+.008 if hit else 1.9
  vertices.append((x,y,z))
  if row<16 and col<2:
   n=row*3+col;faces.extend([(n,n+1,n+3),(n+1,n+4,n+3)])
mesh=bpy.data.meshes.new('Forehead marking');mesh.from_pydata(vertices,[],faces);mesh.update()
obj=bpy.data.objects.new('Forehead marking',mesh);bpy.context.collection.objects.link(obj)
finish(obj,'Forehead marking',mark);parts.append((obj,'Head'))
# Flatten and taper the horn into a forward-sloping hoof.
for obj,b in parts:
 if b.endswith('_Hoof'):
  for v in obj.data.vertices:
   z=v.co.z
   if z<-.07:v.co.z=-.105
   taper=1-.30*max(0,z/.14)
   v.co.x*=taper;v.co.y*=taper
   v.co.y+=max(0,z)*.30
 if obj.name.startswith('Ear') or obj.name.startswith('Inner ear'):
  for v in obj.data.vertices:
   taper=1-.72*max(0,v.co.z/.19)
   v.co.x*=taper;v.co.y*=taper
arm=bpy.data.armatures.new('Horse_Rig');rig=bpy.data.objects.new('Horse_Rig',arm);bpy.context.collection.objects.link(rig)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode='EDIT')
def bone(name,head,tail,parent=None):
 b=arm.edit_bones.new(name);b.head=head;b.tail=tail
 if parent:b.parent=arm.edit_bones[parent]
 return b
bone('Body',(0,.4,1.43),(0,-.5,1.43))
bone('Neck',(0,-.49,1.57),(0,-.94,2.04),'Body')
bone('Head',(0,-.94,2.04),(0,-1.48,1.84),'Neck')
bone('Tail',(0,.81,1.52),(0,1.23,.83),'Body')
for label,x,y,ky,ay in legs:
 bone(label+'_Upper',(x,y,1.35),(x,ky,.78),'Body')
 bone(label+'_Lower',(x,ky,.78),(x,ay,.23),label+'_Upper')
 bone(label+'_Hoof',(x,ay,.23),(x,ay-.12,.04),label+'_Lower')
bpy.ops.object.mode_set(mode='OBJECT')
for obj,bname in parts:
 # Rigid parts follow their bone; the barrel blends into neck at the shoulder.
 if obj==body:
  names=['Body','Neck','Head']+[label+suffix for label,*_ in legs for suffix in ['_Upper','_Lower']]
  groups={n:obj.vertex_groups.new(name=n) for n in names}
  for v in obj.data.vertices:
   p=obj.matrix_world@v.co
   neck=max(0,min(1,(-p.y-.48)/.42))*max(0,min(1,(p.z-1.45)/.42))
   head=max(0,min(1,(-p.y-.91)/.35))
   leg_weight=max(0,min(1,(1.37-p.z)/.36))
   nearest=min(legs,key=lambda leg:(p.x-leg[1])**2+(p.y-leg[2])**2)
   label=nearest[0];lower=max(0,min(1,(.91-p.z)/.26))
   weights={'Body':(1-neck)*(1-leg_weight),'Neck':neck*(1-head)*(1-leg_weight),'Head':neck*head*(1-leg_weight),
    label+'_Upper':leg_weight*(1-lower),label+'_Lower':leg_weight*lower}
   for n,w in weights.items():
    if w:groups[n].add([v.index],w,'REPLACE')
 else:
  g=obj.vertex_groups.new(name=bname);g.add(list(range(len(obj.data.vertices))),1,'REPLACE')
 mod=obj.modifiers.new('Horse deformation','ARMATURE');mod.object=rig
 obj.parent=rig
# Attachment transforms are independent, named empties.
for name,loc,parent in [('Saddle',(0,.05,1.89),'Body'),('Left_Stirrup',(.36,.04,1.25),'Body'),('Right_Stirrup',(-.36,.04,1.25),'Body'),('Left_Rein',(.14,-1.28,1.95),'Head'),('Right_Rein',(-.14,-1.28,1.95),'Head')]:
 obj=bpy.data.objects.new('Attach_'+name,None);bpy.context.collection.objects.link(obj)
 obj.location=loc;obj.parent=rig;obj.parent_type='BONE';obj.parent_bone=parent
 # Bone parenting uses the bone tail as its origin.
 obj.matrix_parent_inverse.identity()
 obj.location=rig.data.bones[parent].matrix_local.inverted()@Vector(loc)
 obj.empty_display_size=.06
# Periodic poses are stored as separate NLA tracks for repeatable runtime export.
rig.animation_data_create()
gaits=[('Idle',48,.035),('Walk',32,.38),('Trot',24,.57),('Canter',20,.72),('Gallop',16,.88)]
for name,frames,amp in gaits:
 for pb in rig.pose.bones:pb.rotation_mode='XYZ';pb.rotation_euler=(0,0,0)
 for frame in range(frames+1):
  phase=2*math.pi*frame/frames
  for label,x,y,ky,ay in legs:
   front=label.startswith('Front');left=label.endswith('.L')
   offset=(0 if left else math.pi)+(math.pi if not front else 0)
   if name in ['Canter','Gallop']:offset=(0 if left else 1.1)+(2.6 if not front else 0)
   swing=math.sin(phase+offset)*amp
   pb=rig.pose.bones[label+'_Upper'];pb.rotation_euler.x=swing;pb.keyframe_insert(data_path='rotation_euler',frame=frame+1)
   pb=rig.pose.bones[label+'_Lower'];pb.rotation_euler.x=max(0,math.cos(phase+offset))*amp*.65;pb.keyframe_insert(data_path='rotation_euler',frame=frame+1)
  for bone_name,angle in [('Body',math.sin(phase*2)*amp*.07),('Neck',math.sin(phase)*amp*.16),('Head',math.sin(phase)*amp*.08),('Tail',math.sin(phase)*.12)]:
   pb=rig.pose.bones[bone_name];pb.rotation_euler.x=angle;pb.keyframe_insert(data_path='rotation_euler',frame=frame+1)
 action=rig.animation_data.action;action.name='Horse_'+name
 track=rig.animation_data.nla_tracks.new();track.name='Horse_'+name
 track.strips.new(action.name,1,action);rig.animation_data.action=None;track.mute=True
for pb in rig.pose.bones:
 pb.rotation_euler=(0,0,0)
scene.frame_start=1;scene.frame_end=49;scene.frame_set(1)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);bpy.context.view_layer.objects.active=rig
scene.render.engine='BLENDER_EEVEE_NEXT' if False else 'CYCLES'
scene.cycles.samples=32
out=root/'assets/blender/cavalry/hexland-horse.blend'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out))
bpy.ops.export_scene.gltf(filepath=str(root/'apps/web/public/assets/cavalry/horse.glb'),export_format='GLB',export_animations=True,export_animation_mode='NLA_TRACKS',export_skins=True,export_yup=True)
