"""Original miniature resource worksites for HexLand's event presentation."""
import bpy, math, random
from pathlib import Path
root=Path(__file__).resolve().parents[2]
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
rng=random.Random(42851)
def material(name,c):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=.98
 return m
timber=material('Weathered timber',(.27,.13,.045))
cut=material('Cut wood',(.55,.32,.12))
rock=material('Slate',(.22,.25,.26))
dark=material('Deep shadow',(.055,.045,.035))
clay=material('Terracotta',(.52,.19,.07))
sand=material('Clay earth',(.39,.17,.07))
def rootgroup(name):
 o=bpy.data.objects.new('Worksite_'+name,None);bpy.context.collection.objects.link(o);return o
def assign(o,name,m,p):
 o.name=name;o.data.materials.append(m);o.parent=p;return o
def box(name,loc,scale,m,p):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.scale=scale;return assign(o,name,m,p)
def rockpiece(loc,scale,m,p):
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,location=loc);o=bpy.context.object;o.scale=scale;return assign(o,'Rock',m,p)
def log(loc,length,r,p):
 bpy.ops.mesh.primitive_cylinder_add(vertices=8,radius=r,depth=length,location=loc,rotation=(0,math.pi/2,0));assign(bpy.context.object,'Log',timber,p)
 for x in [-length/2,length/2]:
  bpy.ops.mesh.primitive_cylinder_add(vertices=8,radius=r*.88,depth=.012,location=(loc[0]+x,loc[1],loc[2]),rotation=(0,math.pi/2,0));assign(bpy.context.object,'Cut end',cut,p)
p=rootgroup('wood')
for y,z in [(-.13,.12),(.13,.12),(0,.33)]:log((0,y,z),.85,.12,p)
p=rootgroup('ore')
# Rock shoulders and a recessed timber-framed opening face local +X.
for side in [-1,1]:
 for i in range(3):
  rockpiece((-.12,side*(.28+i*.07),.13+i*.10),(.34,.18,.23),rock,p)
 rockpiece((-.23,side*.19,.46),(.27,.20,.22),rock,p)
box('Mine opening',(.15,0,.24),(.035,.38,.46),dark,p)
for y in [-.22,.22]:box('Upright',(.20,y,.25),(.09,.09,.50),timber,p)
box('Lintel',(.20,0,.51),(.11,.57,.10),timber,p)
for i in range(4):rockpiece((.28+rng.random()*.25,rng.uniform(-.3,.3),.07),(.10,.09,.10),rock,p)
p=rootgroup('brick')
rockpiece((0,0,.12),(.48,.37,.18),sand,p)
for row in range(3):
 for col in range(3):
  box('Drying brick',((col-1)*.21,(row-1)*.18,.24),(.19,.16,.13),clay,p)
for i in range(3):rockpiece((rng.uniform(-.4,.4),.36,.12),(.12,.12,.12),clay,p)
# Join each material per worksite to keep draw calls low.
for parent in [o for o in bpy.context.scene.objects if o.type=='EMPTY']:
 for m in [timber,cut,rock,dark,clay,sand]:
  objects=[o for o in parent.children if o.type=='MESH' and o.data.materials[0]==m]
  if not objects:continue
  bpy.ops.object.select_all(action='DESELECT')
  for o in objects:o.select_set(True)
  bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join()
  bpy.context.object.name=parent.name+'_'+m.name
bpy.ops.object.select_all(action='SELECT');bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets/blender/hexland-resource-worksites.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'apps/web/public/assets/environment/resource-worksites.glb'),export_format='GLB',use_selection=True,export_apply=True)
