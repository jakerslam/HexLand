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
 # Facial planes and ears break up the blocky source silhouette.
 for side in [-1,1]:
  ellipsoid('Ear',(-.015,side*.195,1.59),(.075,.044,.095),skin,body)
  ellipsoid('Cheek',(.17,side*.105,1.56),(.075,.072,.066),skin,body)
  ellipsoid('Eye',(.203,side*.086,1.64),(.018,.027,.022),hair,body)
  cord('Eyebrow',[(.204,side*.045,1.69),(.197,side*.10,1.70),(.175,side*.145,1.68)],.012,hair,body)
 # A folded collar, shoulder straps and stitched hem remain on the torso pivot.
 for side in [-1,1]:
  cord('Collar piping',[(.19,side*.03,1.405),(.16,side*.15,1.40),(.01,side*.235,1.37)],.023,linen,body)
  cord('Apron shoulder strap',[(.24,side*.12,1.34),(.12,side*.19,1.43),(-.15,side*.17,1.35),(-.20,side*.12,1.02)],.021,leather,body)
  ellipsoid('Brass strap rivet',(.259,side*.12,1.32),(.018,.025,.025),brass,body)
  ellipsoid('Belt pouch',(-.11,side*.26,.92),(.10,.07,.11),leather,body)
  leg=bpy.data.objects['Leg_'+('Right' if side==-1 else 'Left')]
  # Boot cuffs move with their respective leg rather than the torso.
  cord('Boot cuff seam',[(.10,side*.17,.25),(.04,side*.265,.25),(-.08,side*.17,.25),(.04,side*.075,.25),(.10,side*.17,.25)],.014,braid,leg)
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
 cord('Pocket stitched edge',[(.31,-.13,1.05),(.31,-.12,.92),(.31,.12,.92),(.31,.13,1.05)],.009,braid,body)
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(sources/(role+'.blend')))
 bpy.ops.object.select_all(action='SELECT')
 bpy.ops.export_scene.gltf(filepath=str(out/(role+'.glb')),export_format='GLB',use_selection=True,export_yup=True)
