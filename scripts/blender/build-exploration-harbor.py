"""Build the original editable HexLand expedition harbor and optimized GLB.
Run with Blender in background mode from any directory.
"""
import bpy,bmesh,math,random
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[2]
source=root/'assets/blender/exploration'
output=root/'apps/web/public/assets/exploration'
source.mkdir(parents=True,exist_ok=True);output.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.context.preferences.filepaths.save_version=0
rng=random.Random(418)
palette={
 'Limestone':(.65,.52,.34),'Foundation':(.35,.29,.22),'Plaster':(.82,.70,.48),
 'Oak':(.34,.16,.065),'Honey timber':(.53,.28,.10),'Roof tile':(.18,.35,.40),
 'Roof shade':(.13,.27,.32),'Brass':(.69,.43,.13),'Glass':(.12,.31,.34),
 'Ownership cloth':(.13,.34,.65),'Canvas':(.80,.66,.40)}
mats={}
for name,c in palette.items():
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*c,1)
 bs.inputs['Roughness'].default_value=.78 if name!='Glass' else .25
 if name=='Brass':bs.inputs['Metallic'].default_value=.55
 mats[name]=m
cache={}
def meshobj(name,verts,faces,mat,loc=(0,0,0)):
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
 ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);ob.location=loc;me.materials.append(mats[mat]);return ob
def box(name,loc,dim,mat,bevel=.009):
 key=(tuple(dim),mat,bevel)
 if key not in cache:
  bm=bmesh.new();bmesh.ops.create_cube(bm,size=1)
  for v in bm.verts:
   for i in range(3):v.co[i]*=dim[i]
  if bevel:bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(bevel,min(dim)*.3),segments=2,affect='EDGES')
  me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free();me.materials.append(mats[mat]);cache[key]=me
 ob=bpy.data.objects.new(name,cache[key]);bpy.context.collection.objects.link(ob);ob.location=loc;return ob
def beam(a,b,r,mat):
 a,b=Vector(a),Vector(b);v=b-a
 ob=box('Timber joinery',(a+b)/2,(r*2,r*2,v.length),mat,min(.005,r*.35))
 ob.rotation_euler=v.to_track_quat('Z','Y').to_euler()
def gable(x,y,z,w,d,h):
 verts=[(x-w/2,y-d/2,z),(x+w/2,y-d/2,z),(x+w/2,y+d/2,z),(x-w/2,y+d/2,z),(x,y-d/2,z+h),(x,y+d/2,z+h)]
 meshobj('Roof structure',verts,[(0,1,4),(1,2,5,4),(2,3,5),(3,0,4,5)],'Roof shade')
 for side in [-1,1]:
  for row in range(5):
   a=row/5;b=(row+1)/5
   for col in range(7):
    ya=y-d/2+col*d/7+.002;yb=y-d/2+(col+1)*d/7-.002
    xa=x+side*w/2*(1-a);xb=x+side*w/2*(1-b);za=z+h*a+.012;zb=z+h*b+.012
    meshobj('Overlapping glazed tile',[(xa,ya,za),(xa,yb,za),(xb,yb,zb),(xb,ya,zb)],[(0,1,2,3)],'Roof tile' if rng.random()>.24 else 'Roof shade')
  beam((x+side*w/2,y-d/2,z),(x+side*w/2,y+d/2,z),.016,'Oak')
 for yy in [y-d/2,y+d/2]:
  beam((x-w/2,yy,z),(x,yy,z+h),.016,'Honey timber');beam((x,yy,z+h),(x+w/2,yy,z),.016,'Honey timber')
 beam((x,y-d/2,z+h+.02),(x,y+d/2,z+h+.02),.018,'Brass')
# Origin is the coastal settlement node. Pier extends toward local -Y.
box('Stone quay footing',(0,.06,.035),(.86,.68,.07),'Foundation',.025)
for i in range(6):
 for j in range(4):
  box('Quay paving',(-.36+i*.145,-.19+j*.16,.08),(.137,.15,.045),'Limestone' if rng.random()>.25 else 'Foundation',.009)
x,y=-.12,.12
box('Warehouse base',(x,y,.13),(.48,.38,.09),'Limestone')
box('Warehouse plaster',(x,y,.32),(.43,.34,.32),'Plaster')
for xx in [x-.205,x+.205]:
 for yy in [y-.16,y+.16]:box('Warehouse post',(xx,yy,.32),(.036,.036,.36),'Oak')
box('Eaves beam',(x,y,.49),(.49,.39,.045),'Oak')
gable(x,y,.51,.55,.45,.23)
front=y-.18
box('Door surround',(x,front,.28),(.19,.04,.28),'Oak')
box('Door planks',(x,front-.024,.27),(.15,.018,.24),'Honey timber')
for zz in [.20,.33]:box('Door strap',(x,front-.035,zz),(.14,.013,.016),'Brass')
box('Warehouse chimney',(x+.15,y+.10,.62),(.09,.09,.23),'Limestone')
box('Chimney cap',(x+.15,y+.10,.74),(.12,.12,.04),'Foundation')
# Harbor office window and cloth
box('Office window frame',(x+.22,y,.36),(.04,.17,.17),'Oak')
box('Office glazing',(x+.245,y,.36),(.015,.13,.13),'Glass')
beam((x+.25,y-.07,.36),(x+.25,y+.07,.36),.009,'Brass')
beam((.31,.18,.10),(.31,.18,.67),.018,'Oak')
meshobj('Harbor banner',[(.31,.18,.64),(.52,.18,.62),(.48,.18,.49),(.31,.18,.51)],[(0,1,2,3)],'Ownership cloth')
# Pier and piles
for xx in [-.22,.22]:
 beam((xx,-.23,.07),(xx,-.92,.07),.025,'Oak')
 for yy in [-.38,-.68,-.92]:
  beam((xx,yy,-.20),(xx,yy,.14),.031,'Oak')
  box('Mooring cap',(xx,yy,.15),(.08,.08,.035),'Honey timber')
for i in range(12):
 box('Pier plank',(0,-.29-i*.056,.115),(.52,.052,.05),'Honey timber' if i%4 else 'Oak',.006)
# Cargo and lifting frame
for xx,yy in [(.25,-.12),(.23,.02),(.13,-.14)]:
 box('Cargo crate',(xx,yy,.17),(.12,.12,.12),'Oak')
 for dx in [-.04,.04]:box('Crate strap',(xx+dx,yy,.235),(.018,.12,.012),'Honey timber',.003)
for xx in [-.23,.23]:
 beam((xx,-.42,.14),(xx,-.42,.49),.018,'Oak')
 beam((xx,-.42,.43),(xx,-.56,.17),.012,'Oak')
beam((-.25,-.42,.49),(.25,-.42,.49),.022,'Honey timber')
beam((0,-.42,.48),(0,-.42,.28),.009,'Oak')
bpy.ops.wm.save_as_mainfile(filepath=str(source/'harbor.blend'))
# Join by material only for the runtime export. The source retains all components.
groups={}
for ob in list(bpy.context.scene.objects):
 if ob.type=='MESH':groups.setdefault(ob.data.materials[0].name,[]).append(ob)
for name,objects in groups.items():
 bpy.ops.object.select_all(action='DESELECT')
 # Make shared mesh data single-user before joining.
 for ob in objects:ob.data=ob.data.copy();ob.select_set(True)
 bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join()
 objects[0].name='Harbor '+name
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=str(output/'harbor.glb'),export_format='GLB',use_selection=True)
