"""Original HexLand maritime characters, built on the shared articulated worker."""
import bpy, math
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[2]
sources=root/'assets/blender/characters'
exports=root/'apps/web/public/assets/characters'
sources.mkdir(parents=True,exist_ok=True)
exports.mkdir(parents=True,exist_ok=True)
def mat(name,rgb,metal=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*rgb,1)
 p.inputs['Roughness'].default_value=.78;p.inputs['Metallic'].default_value=metal
 return m
def attach(o,body):
 bpy.context.view_layer.update();o.parent=body;o.matrix_parent_inverse=body.matrix_world.inverted()
def mesh(name,verts,faces,material,body):
 data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update()
 o=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(o);o.data.materials.append(material);attach(o,body);return o
def ring(name,z,rx,ry,thick,material,body):
 verts=[];faces=[];n=24
 for i in range(n):
  a=i*math.tau/n
  for d in [-thick,thick]:
   verts.append((rx*math.cos(a),ry*math.sin(a),z+d))
 for i in range(n):
  j=(i+1)%n;faces.append((2*i,2*j,2*j+1,2*i+1))
 return mesh(name,verts,faces,material,body)
for captain in [False,True]:
 name='pirate-captain' if captain else 'pirate-crew'
 bpy.ops.wm.open_mainfile(filepath=str(root/'assets/blender/hexland-worker.blend'))
 body=bpy.data.objects['Worker_Body']
 coat=mat('Maritime indigo wool',(.035,.085,.16))
 trim=mat('Weathered brass trim',(.58,.34,.10),.5)
 red=mat('Faded sea red',(.36,.065,.045))
 leather=mat('Tarred leather',(.105,.052,.028))
 ink=mat('Warm dark features',(.075,.036,.018))
 def oval(label,loc,scale,material,angle=0):
  bpy.ops.mesh.primitive_uv_sphere_add(segments=10,ring_count=5,location=loc)
  o=bpy.context.object;o.name=label;o.scale=scale;o.rotation_euler.x=angle
  o.data.materials.append(material);attach(o,body)
 for side in [-1,1]:
  oval('Eye',(.206,side*.079,1.64),(.026,.036,.031),ink)
  oval('Brow',(.205,side*.082,1.685),(.026,.064,.020),ink,side*.15)
 for m in body.data.materials:
  if 'Ochre linen' in m.name:
   m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*coat.diffuse_color[:3],1)
 if captain:
  # A folded, three-cornered brim with a raised edge and contrasting ribbon.
  verts=[];faces=[];n=36
  for i in range(n):
   a=i*math.tau/n
   corner=((1+math.cos(3*a))/2)**2
   for rad,z in [(.20,1.85),(.34+.13*corner,1.84+.18*(1-corner))]:
    verts.append((rad*math.cos(a),rad*math.sin(a),z))
  for i in range(n):
   j=(i+1)%n;faces.append((2*i,2*j,2*j+1,2*i+1))
  mesh('Folded three-corner hat',verts,faces,leather,body)
  bpy.ops.mesh.primitive_cone_add(vertices=12,radius1=.218,radius2=.16,depth=.20,location=(0,0,1.93))
  crown=bpy.context.object;crown.name='Leather captain crown';crown.data.materials.append(leather);attach(crown,body)
  ring('Hat braid',1.91,.218,.218,.025,trim,body)
  for side in [-1,1]:
   oval('Moustache',(.227,side*.071,1.54),(.035,.085,.030),ink,side*.32)
   mesh('Coat lapel',[(.25,side*.08,1.42),(.24,side*.24,1.34),(.29,side*.09,1.08)],[(0,1,2)],trim,body)
  # Tapered coat tails behind the hips.
  mesh('Captain coat tails',[(-.24,-.23,1.15),(-.24,.23,1.15),(-.42,.30,.63),(-.43,.035,.58),(-.43,-.035,.58),(-.42,-.30,.63)],[(0,1,2,3,4,5)],coat,body)
  ring('Sash',.91,.295,.295,.045,red,body)
  bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=6,location=(.25,-.19,1.93))
  o=bpy.context.object;o.name='Hat brass rosette';o.scale=(.055,.055,.075);o.data.materials.append(trim);attach(o,body)
 else:
  ring('Sailor head scarf',1.82,.315,.315,.05,red,body)
  mesh('Sailor neckerchief',[(.20,-.17,1.42),(.20,.17,1.42),(.29,0,1.16)],[(0,1,2)],red,body)
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(sources/(name+'.blend')))
 bpy.ops.object.select_all(action='SELECT')
 bpy.ops.export_scene.gltf(filepath=str(exports/(name+'.glb')),export_format='GLB',use_selection=True,export_yup=True)
