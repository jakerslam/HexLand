"""Build the original HexLand caravan camel. Run with Blender in background."""
import bpy, math
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[2]
source=root/'assets/blender/hexland-caravan-camel.blend'
output=root/'apps/web/public/assets/transport/caravan-camel.glb'
output.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.context.preferences.filepaths.save_version=0
palette={
 'Fawn coat':(.56,.31,.12),'Sunlit coat':(.72,.46,.21),'Dark muzzle':(.28,.16,.09),
 'Hooves':(.12,.085,.055),'Eyes':(.045,.027,.016),'Saddle leather':(.29,.10,.038),
 'Woven indigo':(.12,.23,.37),'Woven saffron':(.83,.53,.13),'Rope':(.55,.39,.19),
 'Brass':(.69,.41,.10)}
mats={}
for name,color in palette.items():
 m=bpy.data.materials.new(name);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1)
 bs.inputs['Roughness'].default_value=.65 if name!='Brass' else .3
 if name=='Brass':bs.inputs['Metallic'].default_value=.65
 mats[name]=m
def finish(o,name,mat,smooth=True):
 o.name=name;o.data.materials.append(mats[mat])
 if smooth:
  for p in o.data.polygons:p.use_smooth=True
 return o
def oval(name,loc,scale,mat,angle=0):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,location=loc)
 o=bpy.context.object;o.scale=scale;o.rotation_euler.y=angle
 bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
 return finish(o,name,mat)
def segment(name,a,b,r1,r2,mat):
 a,b=Vector(a),Vector(b);v=b-a
 bpy.ops.mesh.primitive_cone_add(vertices=12,radius1=r1,radius2=r2,depth=v.length,location=(a+b)/2)
 o=bpy.context.object;o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
 return finish(o,name,mat)
def box(name,loc,dimensions,mat):
 bpy.ops.mesh.primitive_cube_add(location=loc);o=bpy.context.object;o.scale=tuple(d/2 for d in dimensions)
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 mod=o.modifiers.new('Worn corners','BEVEL');mod.width=min(dimensions)*.18;mod.segments=2
 bpy.ops.object.modifier_apply(modifier=mod.name)
 return finish(o,name,mat,False)
# Body, shoulders and one asymmetric hump.
oval('Barrel',(-.10,0,1.13),(.67,.31,.36),'Fawn coat')
oval('Shoulder',(.36,0,1.18),(.29,.28,.34),'Fawn coat')
oval('Hump',(-.15,0,1.47),(.33,.25,.39),'Sunlit coat',-.14)
segment('Tail',(-.65,0,1.22),(-.79,0,.91),.056,.028,'Fawn coat')
oval('Tail tuft',(-.79,0,.89),(.064,.045,.11),'Dark muzzle')
# Long neck and projecting head.
segment('Neck lower',(.38,0,1.19),(.69,0,1.53),.21,.14,'Fawn coat')
oval('Neck joint',(.68,0,1.52),(.16,.14,.19),'Fawn coat')
segment('Neck upper',(.68,0,1.52),(.83,0,1.72),.14,.12,'Fawn coat')
oval('Head',(.91,0,1.72),(.24,.15,.18),'Sunlit coat',.15)
oval('Muzzle',(1.09,0,1.65),(.22,.14,.12),'Dark muzzle',.12)
for side in [-1,1]:
 oval('Ear',(.79,side*.11,1.88),(.065,.045,.12),'Fawn coat',-.35)
 oval('Eye',(.99,side*.139,1.76),(.044,.025,.038),'Eyes')
 oval('Nostril',(1.23,side*.095,1.68),(.033,.018,.021),'Eyes')
 # Halter cheek strap and nose band.
 segment('Halter',(.85,side*.15,1.76),(1.13,side*.14,1.67),.018,.018,'Saddle leather')
 oval('Halter stud',(.85,side*.16,1.75),(.035,.022,.035),'Brass')
for x in [-.49,.36]:
 for side in [-1,1]:
  y=side*.18;shift=.07*side
  hip=(x,y,1.10);knee=(x+shift,y,.57);ankle=(x-shift,y,.14)
  segment('Upper leg',hip,knee,.115,.072,'Fawn coat')
  oval('Knee',knee,(.077,.071,.082),'Sunlit coat')
  segment('Shin',knee,ankle,.068,.045,'Fawn coat')
  oval('Padded foot',(ankle[0]+.055,y,.10),(.14,.09,.075),'Hooves')
# Cloth and packs flank the hump, with stitched trim and lashings.
for side in [-1,1]:
 y=side*.30
 box('Saddle blanket',(-.17,y,1.22),(.72,.065,.42),'Woven indigo')
 for z in [1.05,1.39]:box('Woven border',(-.17,y+side*.039,z),(.70,.025,.035),'Woven saffron')
 box('Pack frame',(-.15,y+side*.05,1.29),(.58,.09,.26),'Saddle leather')
 for x in [-.37,.04]:
  box('Cargo pouch',(x,y+side*.13,1.21),(.23,.20,.28),'Saddle leather')
  box('Pouch flap',(x,y+side*.24,1.32),(.23,.045,.11),'Woven saffron')
  oval('Buckle',(x,y+side*.265,1.26),(.035,.018,.035),'Brass')
 segment('Girth',(-.10,side*.34,1.31),(-.10,side*.18,.84),.026,.026,'Rope')
# Editable source keeps separate pieces. Runtime export batches by material.
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(source))
groups={}
for o in list(bpy.context.scene.objects):
 if o.type=='MESH':groups.setdefault(o.data.materials[0].name,[]).append(o)
for name,parts in groups.items():
 bpy.ops.object.select_all(action='DESELECT')
 for o in parts:o.select_set(True)
 bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join();parts[0].name='Camel · '+name
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=str(output),export_format='GLB',use_selection=True,export_apply=True)
