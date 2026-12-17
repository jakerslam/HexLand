"""Original HexLand miniatures. Run with Blender in background mode."""
import bpy, math, json
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[2]
source=root/'assets/blender/seafarers'
output=root/'apps/web/public/assets/seafarers'
source.mkdir(parents=True,exist_ok=True);output.mkdir(parents=True,exist_ok=True)
palette={
 'stone':(.62,.48,.29,1),'light':(.83,.71,.47,1),'darkstone':(.29,.26,.21,1),
 'wood':(.32,.15,.065,1),'timber':(.52,.27,.11,1),'roof':(.18,.34,.42,1),
 'gold':(.77,.47,.12,1),'cloth':(.86,.77,.52,1),'red':(.49,.12,.08,1),
 'glass':(.19,.62,.66,1),'green':(.25,.40,.22,1)}
materials={}
for key,color in palette.items():
 m=bpy.data.materials.new('HexLand '+key);m.diffuse_color=color;m.use_nodes=True
 p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
 p.inputs['Base Color'].default_value=color;p.inputs['Roughness'].default_value=.83;materials[key]=m

def clear():
 for obj in list(bpy.data.objects):bpy.data.objects.remove(obj,do_unlink=True)
def finish(o,name,mat):
 o.name=name;o.data.materials.append(materials[mat]);return o
def box(name,xyz,scale,mat):
 bpy.ops.mesh.primitive_cube_add(location=xyz);o=bpy.context.object;o.scale=scale
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 return finish(o,name,mat)
def cone(name,xyz,bottom,top,depth,mat,n=10):
 bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=bottom,radius2=top,depth=depth,location=xyz)
 return finish(bpy.context.object,name,mat)
def mesh(name,verts,faces,mat):
 data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update()
 obj=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(obj);return finish(obj,name,mat)
def beam(a,b,r,mat):
 d=Vector(b)-Vector(a);o=cone('Timber spar',(Vector(a)+Vector(b))/2,r,r,d.length,mat,7)
 o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
def roof(x,y,z,w,d,h,mat='roof'):
 mesh('Pitched roof',[(x-w,y-d,z),(x+w,y-d,z),(x+w,y+d,z),(x-w,y+d,z),(x,y-d,z+h),(x,y+d,z+h)],
      [(0,1,4),(1,2,5,4),(2,3,5),(3,0,4,5)],mat)
def tower(x,y,z,r,h,cap=True):
 cone('Stone tower',(x,y,z+h/2),r,r*.86,h,'stone')
 for k in range(1,4):cone('Masonry course',(x,y,z+h*k/4),r*(1-.14*k/4)*1.02,r*(1-.14*k/4)*1.02,.025,'light')
 if cap:
  cone('Cornice',(x,y,z+h),r*.98,r*.98,.09,'gold')
  cone('Tower roof',(x,y,z+h+r*.6),r*1.12,.025,r*1.2,'roof')
def house(x,y,z,s):
 box('Plaster walls',(x,y,z+s*.35),(s*.45,s*.35,s*.35),'light')
 roof(x,y,z+s*.7,s*.52,s*.42,s*.48)
 box('Door',(x,y-s*.356,z+s*.2),(s*.10,.018,s*.2),'wood')
 box('Chimney',(x+s*.29,y+s*.17,z+s*.97),(s*.08,s*.09,s*.20),'stone')
def vessel(kind):
 sections=[(-1.05,.025,.30),(-.83,.24,.20),(-.4,.35,.16),(.15,.37,.16),(.65,.29,.23),(.86,.22,.29)]
 if kind=='warship':sections=[(y,w*1.13,z*1.12) for y,w,z in sections]
 if kind=='pirate':sections=[(y*1.06,w*(1.08 if y<0 else .93),z*(1.25 if y>.3 else 1)) for y,w,z in sections]
 verts=[]
 for y,w,z in sections:verts.extend([(-w,y,z),(-w*.77,y,-.08),(0,y,-.22),(w*.77,y,-.08),(w,y,z)])
 faces=[(i*5+j,(i+1)*5+j,(i+1)*5+j+1,i*5+j+1) for i in range(len(sections)-1) for j in range(4)]
 faces.extend([(0,1,2,3,4),tuple(range(25,30))]);mesh('Lofted hull',verts,faces,'wood')
 mesh('Deck',[(-w,y,z) for y,w,z in sections]+[(w,y,z) for y,w,z in reversed(sections)],[tuple(range(12))],'timber')
 for side in [-1,1]:
  for (y,w,z),(yy,ww,zz) in zip(sections,sections[1:]):beam((side*w,y,z),(side*ww,yy,zz),.025,'gold' if kind=='warship' else 'timber')
 box('Stern cabin',(0,.62,.36),(.23,.21,.14),'wood')
 roof(0,.62,.50,.27,.25,.12,'red' if kind=='pirate' else 'roof')
 for x in [-.15,0,.15]:box('Cabin window',(x,.405,.38),(.045,.012,.055),'glass')
 for i in range(-3,4):
  beam((i*.075,-.53,.18),(i*.075,.39,.18),.008,'wood')
 if kind=='warship':
  box('Raised aft deck',(0,.56,.53),(.27,.26,.045),'timber')
  for side in [-1,1]:
   for y in [-.52,-.26,0,.26,.5]:
    cone('Painted hull stud',(side*.34,y,.13),.035,.035,.045,'gold',8).rotation_euler.y=math.pi/2
 if kind=='pirate':
  cone('Stern lookout',(0,.70,.64),.12,.16,.20,'wood',8)
  mesh('Split pennant',[(0,.7,.85),(.32,.7,.81),(.19,.7,.74),(.31,.7,.68),(0,.7,.72)],[(0,1,2,3,4)],'red')
 for y,h,width in [(-.37,1.18,.76),(.28,1.02,.65)]:
  beam((0,y,.18),(0,y,h),.035,'wood')
  beam((-width/2,y,h-.10),(width/2,y,h-.10),.021,'timber')
  beam((0,y,h-.03),(0,-.95,.29),.009,'wood');beam((0,y,h-.03),(0,.80,.35),.009,'wood')
  v=[];f=[]
  for j in range(6):
   for i in range(9):
    u=i/8;t=j/5
    v.append(((u-.5)*width*(1-.16*t),y-.06-math.sin(u*math.pi)*math.sin(t*math.pi)*.16,h-.12-t*.52))
    if i<8 and j<5:
     k=j*9+i;f.append((k,k+1,k+10,k+9))
  mesh('Billowed sail',v,f,'darkstone' if kind=='pirate' else 'cloth')
  if kind=='warship':
   for x in [-width*.23,width*.23]:
    beam((x,y-.085,h-.14),(x*.85,y-.085,h-.62),.012,'red')
  mesh('Pennant',[(0,y,h),(.24,y,h-.035),(0,y,h-.10)],[(0,1,2)],'red' if kind!='merchant' else 'gold')
 for name,xyz in {'Bow':(0,-1.05,0),'Stern':(0,.86,0),'Waterline':(0,0,0),'CenterOfMass':(0,0,0),'WakeOrigin':(0,.86,0),'Port':(-.37,0,0),'Starboard':(.37,0,0)}.items():
  o=bpy.data.objects.new('HexLand_'+name,None);bpy.context.collection.objects.link(o);o.location=xyz;o.empty_display_size=.04

def monument(kind,stage):
 cone('Foundation',(0,0,.05),.85,.85,.1,'darkstone',12)
 cone('Dressed plinth',(0,0,.12),.78,.75,.08,'stone',12)
 if stage==1:return
 if kind=='beacon':
  cone('Lighthouse shaft',(0,0,.48),.32,.23,.65,'light')
  if stage>=3:cone('Lantern gallery',(0,0,.83),.34,.34,.08,'gold')
  if stage>=4:
   cone('Lantern',(0,0,1.02),.21,.21,.30,'glass')
   for i in range(6):
    a=i*math.tau/6;beam((.2*math.cos(a),.2*math.sin(a),.87),(.2*math.cos(a),.2*math.sin(a),1.17),.018,'gold')
   cone('Lantern cap',(0,0,1.25),.30,.02,.22,'roof')
 elif kind in ['citadel','fortress']:
  box('Curtain walls',(0,0,.32),(.52,.43,.16),'stone')
  for x in [-.48,.48]:
   for y in [-.39,.39]:tower(x,y,.20,.20,.53 if stage>=3 else .29,stage>=4)
  if stage>=4:
   house(0,0,.46,.46)
   for x in [-.3,-.1,.1,.3]:
    for y in [-.43,.43]:box('Crenellation',(x,y,.53),(.065,.07,.07),'light')
 elif kind=='observatory':
  cone('Round hall',(0,0,.40),.48,.48,.40,'light',16)
  if stage>=3:cone('Dome drum',(0,0,.65),.50,.50,.12,'gold',16)
  if stage>=4:
   bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=.46,location=(0,0,.70))
   o=bpy.context.object;o.scale.z=.85;finish(o,'Copper dome','roof')
   cone('Dome finial',(0,0,1.12),.06,.015,.16,'gold')
 elif kind=='shipyard':
  for x in [-.45,.45]:box('Workshop',(x,.15,.34),(.22,.37,.17),'light')
  if stage>=3:
   for x in [-.45,.45]:roof(x,.15,.51,.25,.41,.20)
   beam((0,-.5,.20),(0,-.5,.94),.055,'wood')
  if stage>=4:
   beam((0,-.5,.9),(0,.34,1.12),.045,'timber')
   beam((0,-.5,.24),(0,.34,1.12),.025,'wood')
 elif kind=='aqueduct':
  for x in [-.6,-.2,.2,.6]:
   box('Pier',(x,0,.42),(.10,.19,.25),'stone')
  if stage>=3:
   for x in [-.4,0,.4]:
    for k in range(7):
     a=math.pi*k/6;box('Arch stone',(x+.2*math.cos(a),0,.42+.2*math.sin(a)),(.072,.19,.071),'light')
  if stage>=4:
   box('Channel',(0,0,.69),(.78,.22,.09),'stone');box('Water',(0,0,.79),(.74,.12,.02),'glass')
 elif kind=='village':
  house(-.32,.12,.16,.56)
  if stage>=3:house(.31,.18,.16,.48)
  if stage>=4:
   box('Market stall',(0,-.38,.31),(.30,.15,.05),'timber')
   roof(0,-.38,.55,.34,.20,.12,'red')

manifest={}
for kind in ['merchant','warship','pirate','fortress','village','beacon','citadel','observatory','shipyard','aqueduct']:
 stages=[0] if kind in ['merchant','warship','pirate','fortress','village'] else [1,2,3,4]
 for stage in stages:
  clear()
  if kind in ['merchant','warship','pirate']:vessel(kind)
  else:monument(kind,stage or 4)
  name=kind+(('-'+str(stage)) if stage else '')
  bpy.context.scene['hexland_asset']=name
  bpy.context.scene['coordinate_convention']='Blender Z up, vessel bow -Y, waterline Z=0'
  bpy.context.scene['license']='Original HexLand procedural artwork'
  bpy.context.preferences.filepaths.save_version=0
  bpy.ops.wm.save_as_mainfile(filepath=str(source/(name+'.blend')))
  # Keep the editable components in the .blend. Merge the export by material
  # to reduce runtime draw calls without changing the authored source.
  groups={}
  for obj in list(bpy.context.scene.objects):
   if obj.type=='MESH' and obj.data.materials:groups.setdefault(obj.data.materials[0].name,[]).append(obj)
  for mat,objects in groups.items():
   if len(objects)<2:continue
   bpy.ops.object.select_all(action='DESELECT')
   for obj in objects:obj.select_set(True)
   bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join()
   objects[0].name='Export '+mat
  bpy.ops.object.select_all(action='SELECT')
  bpy.ops.export_scene.gltf(filepath=str(output/(name+'.glb')),export_format='GLB',export_extras=True)
  tris=sum(len(p.vertices)-2 for o in bpy.context.scene.objects if o.type=='MESH' for p in o.data.polygons)
  manifest[name]={'triangles':tris,'source':str((source/(name+'.blend')).relative_to(root)),'glb':str((output/(name+'.glb')).relative_to(root))}
(root/'assets/metadata/seafarers-assets.json').write_text(json.dumps({'provenance':'Original procedural Blender artwork','axes':'Blender Z-up, bow -Y, waterline Z=0','assets':manifest},indent=2)+'\n')
