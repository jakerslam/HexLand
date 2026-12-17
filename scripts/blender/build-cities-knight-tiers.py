"""Derive cosmetic Cities & Knights rider variants from the original shared rig."""
import bpy,math
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[2]
source=root/'assets/blender/cavalry/hexland-rider.blend'
out=root/'apps/web/public/assets/cities-knights/models'
src=root/'assets/blender/cities-knights'
out.mkdir(parents=True,exist_ok=True)
def mat(name,color,metal,rough):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1)
 p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;return m
for tier in [1,2,3]:
 bpy.ops.wm.open_mainfile(filepath=str(source))
 bpy.context.preferences.filepaths.save_version=0
 rig=bpy.data.objects['Rider_Rig']
 leather=mat('Tier padded leather',(.25,.11,.045),.05,.8)
 gold=mat('Tier brass trim',(.67,.40,.11),.65,.36)
 cloth=mat('Ownership cloth',(.13,.36,.65),.0,.8)
 if tier==1:
  for m in bpy.data.materials:
   if 'brushed steel' in m.name:
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(.30,.18,.09,1)
    p.inputs['Metallic'].default_value=.12;p.inputs['Roughness'].default_value=.78
 def bind(o,name,material,bone):
  o.name=name;o.data.materials.clear();o.data.materials.append(material)
  group=o.vertex_groups.new(name=bone);group.add(list(range(len(o.data.vertices))),1,'REPLACE')
  mod=o.modifiers.new('Shared rider deformation','ARMATURE');mod.object=rig;o.parent=rig
 def oval(name,loc,scale,material,bone):
  bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,location=loc)
  o=bpy.context.object
  for v in o.data.vertices:
   for i in range(3):v.co[i]*=scale[i]
  for p in o.data.polygons:p.use_smooth=True
  bind(o,name,material,bone)
 # A compact heraldic shield gives each rider a readable side profile.
 oval('Shield leather rim',(.34,-.24,2.20),(.055,.19,.25),leather,'Forearm.L')
 oval('Shield face',(.382,-.24,2.20),(.035,.16,.22),cloth,'Forearm.L')
 if tier>=2:
  oval('Raised shield boss',(.415,-.24,2.20),(.035,.055,.06),gold,'Forearm.L')
  for side in [-1,1]:
   oval('Gorget ridge',(side*.12,-.055,2.48),(.055,.13,.055),gold,'Torso')
   oval('Helmet brow rim',(side*.085,-.145,2.73),(.09,.05,.026),gold,'Head')
 if tier==3:
  oval('High helmet comb',(0,.035,2.89),(.048,.24,.14),cloth,'Head')
  for side in [-1,1]:
   for i in range(3):
    oval('Overlapping shoulder lamella',(side*(.27+i*.018),.015,2.29-i*.052),(.135-i*.012,.15-i*.012,.063),gold if i==0 else leather,'Arm'+('.L' if side==1 else '.R'))
   oval('Engraved breastplate border',(side*.13,-.14,2.31),(.032,.035,.16),gold,'Torso')
 if tier>=2:
  for side,tag in [(-1,'.R'),(1,'.L')]:
   oval('Embossed shoulder rim',(side*.25,0,2.36),(.16,.17,.035),gold,'Arm'+tag)
 if tier==3:
  oval('Helmet crest',(0,.035,2.86),(.045,.23,.10),cloth,'Head')
  for side,tag in [(-1,'.R'),(1,'.L')]:
   oval('Layered shoulder plate',(side*.30,.015,2.30),(.12,.15,.085),gold,'Arm'+tag)
  mesh=bpy.data.meshes.new('Mantle panels')
  mesh.from_pydata([(-.22,.11,2.43),(.22,.11,2.43),(.30,.23,1.91),(0,.27,1.87),(-.30,.23,1.91)],[],[(0,1,3),(1,2,3),(0,3,4)])
  mesh.update();o=bpy.data.objects.new('Heraldic mantle',mesh);bpy.context.collection.objects.link(o);bind(o,'Heraldic mantle',cloth,'Torso')
 # A standing pose uses the same rider rig for the inactive map marker.
 from mathutils import Vector
 rig.animation_data_create()
 rig.animation_data.action=None
 for side in ['.L','.R']:
  parent_delta=None
  for part in ['Thigh','Shin']:
   bone=rig.data.bones[part+side];pose=rig.pose.bones[part+side]
   direction=(bone.tail_local-bone.head_local).normalized()
   delta=direction.rotation_difference(Vector((0,0,-1)))
   basis=bone.matrix_local.to_quaternion()
   if parent_delta:local=basis.inverted() @ parent_delta.inverted() @ delta @ basis
   else:local=basis.inverted() @ delta @ basis
   pose.rotation_mode='QUATERNION';pose.rotation_quaternion=local
   pose.keyframe_insert(data_path='rotation_quaternion',frame=1)
   pose.keyframe_insert(data_path='rotation_quaternion',frame=33)
   parent_delta=delta
 action=rig.animation_data.action;action.name='Rider_Dismounted'
 track=rig.animation_data.nla_tracks.new();track.name=action.name
 track.strips.new(action.name,1,action);rig.animation_data.action=None;track.mute=True
 from mathutils import Matrix
 for pose in rig.pose.bones:
  pose.rotation_mode='QUATERNION'
  pose.matrix_basis=Matrix.Identity(4)
 bpy.context.scene.frame_set(1)
 bpy.ops.object.select_all(action='DESELECT')
 rig.select_set(True)
 for o in rig.children:o.select_set(True)
 bpy.context.view_layer.objects.active=rig
 bpy.ops.wm.save_as_mainfile(filepath=str(src/('rider-tier-'+str(tier)+'.blend')))
 bpy.ops.export_scene.gltf(filepath=str(out/('rider-tier-'+str(tier)+'.glb')),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_skins=True,export_yup=True)
