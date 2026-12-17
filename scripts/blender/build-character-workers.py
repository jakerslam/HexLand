"""Create occupational variants on the original HexLand worker pivots."""
import bpy, math
from pathlib import Path
root=Path(__file__).resolve().parents[2]
sources=root/'assets/blender/characters'
out=root/'apps/web/public/assets/characters'
def material(name,color):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=.9
 return m
def attach(o,body):
 bpy.context.view_layer.update();o.parent=body;o.matrix_parent_inverse=body.matrix_world.inverted()
def cone(name,z,r1,r2,depth,mat,body):
 bpy.ops.mesh.primitive_cone_add(vertices=16,radius1=r1,radius2=r2,depth=depth,location=(0,0,z))
 o=bpy.context.object;o.name=name;o.data.materials.append(mat);attach(o,body)
def panel(name,vertices,faces,mat,body):
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
 o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.data.materials.append(mat);attach(o,body)
for role in ['farmer','builder']:
 bpy.ops.wm.open_mainfile(filepath=str(root/'assets/blender/hexland-worker.blend'))
 body=bpy.data.objects['Worker_Body']
 straw=material('Woven straw',(.63,.42,.15))
 braid=material('Woven hat braid',(.35,.22,.065))
 leather=material('Weathered apron leather',(.28,.13,.055))
 linen=material('Apron linen',(.64,.55,.35))
 if role=='farmer':
  cone('Broad straw brim',1.81,.43,.40,.045,straw,body)
  cone('Woven crown',1.93,.24,.15,.22,straw,body)
  cone('Braided hat band',1.85,.247,.24,.055,braid,body)
  # Subtle concentric stitches describe the woven brim.
  for radius in [.29,.35,.39]:
   bpy.ops.mesh.primitive_torus_add(major_radius=radius,minor_radius=.005,major_segments=24,minor_segments=4,location=(0,0,1.836))
   o=bpy.context.object;o.name='Brim weave';o.data.materials.append(braid);attach(o,body)
  apron=linen
 else:
  apron=leather
  cone('Work cap band',1.81,.29,.27,.07,leather,body)
 panel('Work apron',[(.245,-.13,1.39),(.245,.13,1.39),(.29,.21,.88),(.25,.24,.68),(.25,-.24,.68),(.29,-.21,.88)],[(0,1,2,3,4,5)],apron,body)
 panel('Apron pocket',[(.305,-.13,1.05),(.305,.13,1.05),(.305,.12,.91),(.305,-.12,.91)],[(0,1,2,3)],leather if role=='farmer' else linen,body)
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(sources/(role+'.blend')))
 bpy.ops.object.select_all(action='SELECT')
 bpy.ops.export_scene.gltf(filepath=str(out/(role+'.glb')),export_format='GLB',use_selection=True,export_yup=True)
