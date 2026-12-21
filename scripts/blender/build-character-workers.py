"""Create occupational variants on the original HexLand worker pivots."""
import bpy, math, bmesh
from pathlib import Path
root=Path(__file__).resolve().parents[2]
sources=root/'assets/blender/characters'
out=root/'apps/web/public/assets/characters'
def material(name,color):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=.9
 return m
def attach(o,body):
 bpy.context.view_layer.update()
 armature=next((modifier.object for modifier in body.modifiers if modifier.type=='ARMATURE' and modifier.object),None)
 if not armature:
  o.parent=body;o.matrix_parent_inverse=body.matrix_world.inverted();return
 z=o.location.z
 if body.name.startswith('Leg_'):bone='LowerLeg.L' if 'Left' in body.name else 'LowerLeg.R'
 elif body.name.startswith('Arm_'):bone='UpperArm.L' if 'Left' in body.name else 'UpperArm.R'
 else:bone='Head' if z>1.48 else 'Hips' if z<.96 else 'Chest'
 world=o.matrix_world.copy();o.parent=armature;o.parent_type='BONE';o.parent_bone=bone;o.matrix_world=world

def remove_hardhat():
 head=bpy.data.objects['Worker_Head'];mesh=head.data
 bm=bmesh.new();bm.from_mesh(mesh)
 bm.faces.ensure_lookup_table()
 faces=[face for face in bm.faces if face.material_index==0]
 bmesh.ops.delete(bm,geom=faces,context='FACES_ONLY')
 bm.to_mesh(mesh);bm.free();mesh.update()
def cone(name,z,r1,r2,depth,mat,body):
 bpy.ops.mesh.primitive_cone_add(vertices=16,radius1=r1,radius2=r2,depth=depth,location=(0,0,z))
 o=bpy.context.object;o.name=name;o.data.materials.append(mat);attach(o,body)
def panel(name,vertices,faces,mat,body):
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
 o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.data.materials.append(mat);attach(o,body)
def ellipsoid(name,loc,scale,mat,parent):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,location=loc)
 o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(mat)
 for p in o.data.polygons:p.use_smooth=True
 attach(o,parent)
def cord(name,points,radius,mat,parent):
 curve=bpy.data.curves.new(name,'CURVE');curve.dimensions='3D';curve.bevel_depth=radius;curve.bevel_resolution=1
 spline=curve.splines.new('POLY');spline.points.add(len(points)-1)
 for p,co in zip(spline.points,points):p.co=(*co,1)
 o=bpy.data.objects.new(name,curve);bpy.context.collection.objects.link(o)
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
 bpy.ops.object.convert(target='MESH');o=bpy.context.object;o.data.materials.append(mat);attach(o,parent)
for role in ['farmer','builder']:
 bpy.ops.wm.open_mainfile(filepath=str(root/'assets/blender/hexland-worker.blend'))
 body=bpy.data.objects['Worker_Body']
 straw=material('Woven straw',(.63,.42,.15))
 braid=material('Woven hat braid',(.35,.22,.065))
 leather=material('Weathered apron leather',(.28,.13,.055))
 linen=material('Apron linen',(.64,.55,.35))
 skin=material('Warm skin',(.61,.30,.15))
 hair=material('Chestnut hair',(.14,.065,.025))
 brass=material('Aged brass',(.52,.32,.095))
 palette={'farmer':{'Worker_Vest':(.24,.31,.12),'Worker_Yellow':(.63,.43,.16)},
          'builder':{'Worker_Vest':(.27,.075,.035),'Worker_Yellow':(.22,.30,.34)}}[role]
 for slot in body.data.materials:
  if slot and slot.name in palette:
   color=palette[slot.name];principled=next(n for n in slot.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
   principled.inputs['Base Color'].default_value=(*color,1);slot.diffuse_color=(*color,1)
 if role=='farmer':remove_hardhat()

 if role=='farmer':
  # Replace the hardhat with a compact straw hat sized to the head bone.
  ellipsoid('Chestnut hair',(-.105,0,1.64),(.095,.12,.125),hair,body)
  cone('Broad straw brim',1.785,.245,.23,.04,straw,body)
  cone('Woven crown',1.87,.165,.12,.15,straw,body)
  cone('Braided hat band',1.82,.172,.165,.04,braid,body)
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(sources/(role+'.blend')))
 armature=bpy.data.objects['CharacterArmature'];armature.animation_data_create();armature.animation_data.action=None
 for track in list(armature.animation_data.nla_tracks):armature.animation_data.nla_tracks.remove(track)
 for suffix in ['Idle_Neutral','Walk','Run','Interact']:
  action=next(action for action in bpy.data.actions if action.name.endswith(suffix))
  track=armature.animation_data.nla_tracks.new();track.name=suffix
  track.strips.new(suffix,int(action.frame_range[0]),action)
 bpy.ops.object.select_all(action='SELECT')
 bpy.ops.export_scene.gltf(filepath=str(out/(role+'.glb')),export_format='GLB',use_selection=True,export_yup=True,export_animation_mode='NLA_TRACKS')
