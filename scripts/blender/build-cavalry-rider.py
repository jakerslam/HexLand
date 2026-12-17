"""Original modular seated rider. Coordinates match build-cavalry-horse.py."""
import bpy, math
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[2]
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(name,c,metal=0,rough=.65):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1)
 p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 return m
steel=mat('Rider | brushed steel',(.28,.34,.38),.72,.38)
edge=mat('Rider | brass trim',(.52,.31,.09),.64,.42)
leather=mat('Rider | leather',(.13,.055,.026))
cloth=mat('Rider | ownership cloth',(.14,.28,.50))
dark=mat('Rider | mail and joints',(.065,.077,.084),.48,.62)
parts=[]
def add(obj,name,material,bone,bevel=0):
 obj.name=name;obj.data.materials.clear();obj.data.materials.append(material)
 if bevel:
  mod=obj.modifiers.new('Forged edges','BEVEL');mod.width=bevel;mod.segments=3
  mod=obj.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 parts.append((obj,bone));return obj
def oval(name,loc,scale,m,b):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,location=loc)
 o=bpy.context.object
 for v in o.data.vertices:
  for i in range(3):v.co[i]*=scale[i]
 for p in o.data.polygons:p.use_smooth=True
 return add(o,name,m,b)
def plate(name,a,b,r1,r2,m,bone):
 a,b=Vector(a),Vector(b)
 bpy.ops.mesh.primitive_cone_add(vertices=16,radius1=r1,radius2=r2,depth=(b-a).length,location=(a+b)/2)
 o=bpy.context.object;o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler()
 return add(o,name,m,bone,.018)
oval('Padded seat',(0,.02,1.98),(.24,.20,.17),dark,'Pelvis')
oval('Cuirass',(0,-.01,2.24),(.245,.155,.32),steel,'Torso')
plate('Belt',(0,.01,2.01),(0,.01,2.075),.20,.20,leather,'Pelvis')
oval('Belt clasp',(0,-.19,2.04),(.068,.025,.046),edge,'Pelvis')
oval('Gorget',(0,-.01,2.48),(.16,.14,.09),edge,'Torso')
oval('Helmet',(0,-.015,2.65),(.172,.17,.22),steel,'Head')
oval('Visor',(0,-.145,2.64),(.15,.055,.095),dark,'Head')
oval('Brow ridge',(0,-.15,2.73),(.16,.06,.035),edge,'Head')
# A short tabard panel follows the chest.
oval('Tabard',(0,-.143,2.23),(.15,.035,.23),cloth,'Torso')
for side,tag in [(-1,'.R'),(1,'.L')]:
 shoulder=(side*.23,0,2.41);elbow=(side*.29,-.18,2.20);hand=(side*.15,-.38,2.13)
 oval('Pauldron',shoulder,(.15,.16,.13),steel,'Arm'+tag)
 plate('Upper arm',shoulder,elbow,.10,.085,dark,'Arm'+tag)
 oval('Elbow',elbow,(.095,.095,.095),edge,'Forearm'+tag)
 plate('Vambrace',elbow,hand,.095,.065,steel,'Forearm'+tag)
 oval('Glove',hand,(.073,.085,.07),leather,'Forearm'+tag)
 hip=(side*.14,.02,1.98);knee=(side*.33,-.23,1.68);foot=(side*.36,-.07,1.39)
 plate('Cuisses',hip,knee,.13,.105,steel,'Thigh'+tag)
 oval('Poleyn',knee,(.11,.115,.11),edge,'Shin'+tag)
 plate('Greave',knee,foot,.10,.075,steel,'Shin'+tag)
 oval('Boot',(side*.36,-.14,1.38),(.085,.17,.075),leather,'Shin'+tag)
arm=bpy.data.armatures.new('Rider_Rig');rig=bpy.data.objects.new('Rider_Rig',arm);bpy.context.collection.objects.link(rig)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode='EDIT')
def bone(n,a,b,parent=None):
 x=arm.edit_bones.new(n);x.head=a;x.tail=b
 if parent:x.parent=arm.edit_bones[parent]
bone('Pelvis',(0,.02,1.90),(0,.02,2.08))
bone('Torso',(0,.02,2.08),(0,0,2.48),'Pelvis')
bone('Head',(0,0,2.48),(0,0,2.86),'Torso')
for side,tag in [(-1,'.R'),(1,'.L')]:
 bone('Arm'+tag,(side*.23,0,2.41),(side*.29,-.18,2.20),'Torso')
 bone('Forearm'+tag,(side*.29,-.18,2.20),(side*.15,-.38,2.13),'Arm'+tag)
 bone('Thigh'+tag,(side*.14,.02,1.98),(side*.33,-.23,1.68),'Pelvis')
 bone('Shin'+tag,(side*.33,-.23,1.68),(side*.36,-.07,1.39),'Thigh'+tag)
bpy.ops.object.mode_set(mode='OBJECT')
for obj,b in parts:
 g=obj.vertex_groups.new(name=b);g.add(list(range(len(obj.data.vertices))),1,'REPLACE')
 mod=obj.modifiers.new('Rider deformation','ARMATURE');mod.object=rig
 obj.parent=rig
rig.animation_data_create()
for gait,frames,amp in [('Idle',48,.035),('Walk',32,.38),('Trot',24,.57),('Canter',20,.72),('Gallop',16,.88)]:
 for frame in range(frames+1):
  phase=2*math.pi*frame/frames
  for name,factor in [('Pelvis',.055),('Torso',-.11),('Head',-.045),('Arm.L',.035),('Arm.R',.035)]:
   pb=rig.pose.bones[name];pb.rotation_mode='XYZ'
   pb.rotation_euler.x=math.sin(phase*2)*amp*factor
   pb.keyframe_insert(data_path='rotation_euler',frame=frame+1)
 action=rig.animation_data.action;action.name='Rider_'+gait
 track=rig.animation_data.nla_tracks.new();track.name=action.name;track.strips.new(action.name,1,action)
 rig.animation_data.action=None;track.mute=True
for pb in rig.pose.bones:pb.rotation_euler=(0,0,0)
scene=bpy.context.scene;scene.frame_set(1);scene.frame_end=49
bpy.ops.object.select_all(action='DESELECT')
rig.select_set(True)
for obj,_ in parts:obj.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets/blender/cavalry/hexland-rider.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'apps/web/public/assets/cavalry/rider.glb'),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_skins=True,export_yup=True)
