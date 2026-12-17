"""Build original modular HexLand bandits, cargo and transform-rig animation."""
import bpy, math, random
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'apps/web/public/assets/robbers'
SRC=ROOT/'assets/blender/robbers'
OUT.mkdir(parents=True,exist_ok=True);SRC.mkdir(parents=True,exist_ok=True)
random.seed(42)
def mat(n,c,rough=.8,metal=0):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1)
 p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 return m
def empty(n,loc=(0,0,0),parent=None):
 o=bpy.data.objects.new(n,None);bpy.context.collection.objects.link(o);o.empty_display_size=.08
 o.parent=parent;o.location=loc;return o
def sphere(n,loc,scale,m,parent=None):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10)
 o=bpy.context.object;o.name=n;o.parent=parent;o.location=loc;o.scale=scale;o.data.materials.append(m)
 for p in o.data.polygons:p.use_smooth=True
 return o
def box(n,loc,scale,m,parent=None):
 bpy.ops.mesh.primitive_cube_add(size=1)
 o=bpy.context.object;o.name=n;o.parent=parent;o.location=loc;o.scale=scale;o.data.materials.append(m)
 b=o.modifiers.new('Rounded edges','BEVEL');b.width=.12;b.segments=3
 o.modifiers.new('Corner normals','WEIGHTED_NORMAL');return o
def tube(n,pts,r,m,parent=None):
 cu=bpy.data.curves.new(n,'CURVE');cu.dimensions='3D';cu.resolution_u=8;cu.bevel_depth=r;cu.bevel_resolution=2
 sp=cu.splines.new('POLY');sp.points.add(len(pts)-1)
 for p,v in zip(sp.points,pts):p.co=(*v,1)
 o=bpy.data.objects.new(n,cu);bpy.context.collection.objects.link(o);o.parent=parent;cu.materials.append(m)
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
 bpy.ops.object.convert(target='MESH');return bpy.context.object
def ring(n,center,rx,ry,r,m,parent=None):
 return tube(n,[(center[0]+rx*math.cos(i*math.tau/32),center[1]+ry*math.sin(i*math.tau/32),center[2]) for i in range(33)],r,m,parent)
def setup():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 bpy.context.preferences.filepaths.save_version=0
def export(name):
 bpy.ops.wm.save_as_mainfile(filepath=str(SRC/(name+'.blend')))
 bpy.ops.object.select_all(action='SELECT')
 bpy.ops.export_scene.gltf(filepath=str(OUT/(name+'.glb')),export_format='GLB',export_yup=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_extras=True)
def sack(parent,fill,cloth,seam,patch):
 # Uneven ring loft with pinched shoulders and a rolled neck.
 rings=[(-.35,.06,.05),(-.32,.16,.12),(-.27,.24,.17),(-.20,.29,.20),
        (-.10,.31,.21),(.02,.29,.20),(.12,.23,.16),(.20,.15,.11),(.255,.085,.075),(.33,.11,.09)]
 verts=[];faces=[];N=32
 for j,(z,rx,ry) in enumerate(rings):
  for i in range(N):
   a=i*math.tau/N;f=1+.085*math.sin(3*a+j*.65)+(.025+.035*j/len(rings))*math.cos(9*a-j*.4)
   verts.append((rx*math.cos(a)*f+.035*math.sin(j*.7),ry*math.sin(a)*f,z))
 for j in range(len(rings)-1):
  for i in range(N):faces.append((j*N+i,j*N+(i+1)%N,(j+1)*N+(i+1)%N,(j+1)*N+i))
 faces.append(tuple(reversed(range(N))))
 me=bpy.data.meshes.new('Hand sewn sack loft');me.from_pydata(verts,[],faces);me.update();me.materials.append(cloth)
 o=bpy.data.objects.new('Sack fabric',me);bpy.context.collection.objects.link(o);o.parent=parent
 for p in me.polygons:p.use_smooth=True
 parent.scale=(1,1,fill)
 ring('Twine binding',(0,0,.255),.095,.08,.018,seam,parent)
 tube('Loose cord',[(.07,-.06,.26),(.14,-.10,.22),(.17,-.13,.12)],.012,seam,parent)
 tube('Back seam',[(rx*.04,-ry*1.025,z) for z,rx,ry in rings],.012,seam,parent)
 box('Sewn patch',(.13,-.165,-.10),(.15,.025,.16),patch,parent).rotation_euler.y=.16
 for i in range(5):
  x=.07+i*.03
  tube('Patch stitch',[(x,-.183,-.18),(x+.012,-.184,-.165)],.004,seam,parent)
 box('Rear sewn patch',(-.09,.17,-.13),(.17,.025,.17),patch,parent).rotation_euler.y=-.18
 for i in range(5):
  x=-.16+i*.03
  tube('Rear patch stitch',[(x,.188,-.20),(x+.012,.189,-.185)],.004,seam,parent)
 for a in [-.8,.7,2.3,3.7]:
  pts=[]
  for z,rx,ry in rings[1:6]:
   pts.append((rx*math.cos(a)*1.045,ry*math.sin(a)*1.045,z))
  tube('Gathered cloth fold',pts,.008,cloth,parent)
 for i in range(9):
  z=-.25+i*.046
  tube('Hand sewn seam stitch',[(-.018,-.205,z),(.018,-.205,z+.014)],.004,seam,parent)
 return o
def batch_rigid_meshes():
 # Preserve each animated joint while reducing draw calls within it.
 deps=bpy.context.evaluated_depsgraph_get()
 groups={}
 for o in list(bpy.context.scene.objects):
  if o.type!='MESH' or not o.data.materials:continue
  key=(o.parent.name if o.parent else '',o.data.materials[0].name)
  groups.setdefault(key,[]).append(o)
 for key,objects in groups.items():
  if len(objects)<2:continue
  for o in objects:
   if o.modifiers:
    evaluated=o.evaluated_get(deps)
    mesh=bpy.data.meshes.new_from_object(evaluated)
    o.modifiers.clear();o.data=mesh
  bpy.ops.object.select_all(action='DESELECT')
  for o in objects:o.select_set(True)
  bpy.context.view_layer.objects.active=objects[0]
  bpy.ops.object.join()
  objects[0].name='Surface '+key[1]
for role in ['robber','scout','guard','looter']:
 setup()
 burg=mat('Oxblood wool',(.20,.025,.048));lining=mat('Faded wine lining',(.34,.063,.08))
 leather=mat('Worn hide',(.19,.085,.037));edge=mat('Leather edge',(.34,.17,.065))
 skin=mat('Warm skin',(.54,.29,.15));dark=mat('Deep shadow',(.045,.025,.019))
 brass=mat('Antique brass',(.55,.32,.10),.4,.55);linen=mat('Undershirt',(.48,.36,.19))
 if role=='scout':burg.diffuse_color=(.16,.23,.11,1);burg.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=burg.diffuse_color
 if role=='looter':burg.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.28,.16,.065,1)
 root=empty('BanditRoot');hips=empty('Hips',(0,0,.72),root);body=empty('Spine',(0,0,.12),hips)
 sphere('Tunic',(0,0,.20),(.25,.17,.32),linen,body)
 sphere('Leather cuirass',(0,-.015,.24),(.25,.18,.25),leather,body)
 ring('Belt',(0,0,.03),.23,.16,.032,edge,body)
 box('Buckle',(0,-.18,.03),(.12,.035,.09),brass,body)
 for x in [-.21,.21]:
  box('Belt pouch',(x,.025,-.025),(.13,.14,.17),leather,body)
 # Cross-body harness and hand-sewn vest edging.
 tube('Sack shoulder harness',[(.22,.12,.42),(.16,-.14,.43),(.06,-.19,.29),(-.10,-.18,.11),(-.21,-.11,.04)],.032,edge,body)
 for z in [.15,.23,.31]:
  sphere('Leather fastening',(-.08,-.19,z),(.018,.012,.018),brass,body)
 # Cloak is an open, curved sheet, with a scalloped hem.
 verts=[];faces=[]
 for j in range(5):
  t=j/4
  for i in range(13):
   a=math.pi*i/12
   verts.append(((.24+t*.17)*math.cos(a),.015+(.13+t*.16)*math.sin(a),.45-t*.67+.025*t*math.cos(5*a)))
 for j in range(4):
  for i in range(12):a=j*13+i;faces.append((a,a+1,a+14,a+13))
 me=bpy.data.meshes.new('Folded cloak');me.from_pydata(verts,[],faces);me.materials.append(burg)
 o=bpy.data.objects.new('Weathered cloak',me);bpy.context.collection.objects.link(o);o.parent=body
 head=empty('Head',(0,-.015,.49),body)
 sphere('Hood back',(0,.025,.10),(.235,.21,.255),burg,head)
 sphere('Face',(0,-.145,.09),(.15,.115,.18),skin,head)
 sphere('Nose',(0,-.255,.08),(.052,.063,.055),skin,head)
 for x in [-.072,.072]:
  sphere('Eye',(x,-.241,.13),(.028,.018,.023),dark,head)
  sphere('Brow',(x,-.235,.17),(.065,.025,.022),leather,head).rotation_euler.y=x*2
 tube('Hood crown seam',[(0,-.13,.30),(0,-.04,.35),(0,.10,.32),(0,.20,.20)],.009,lining,head)
 # Rim around the face in the frontal plane
 tube('Hood hem',[(.17*math.cos(i*math.tau/32),-.172,.10+.20*math.sin(i*math.tau/32)) for i in range(33)],.035,lining,head)
 arms=[];legs=[]
 for side in [-1,1]:
  label='L' if side<0 else 'R'
  arm=empty('Arm'+label,(side*.245,0,.39),body)
  sphere('Sleeve',(0,0,-.14),(.105,.105,.18),burg,arm)
  elbow=empty('Elbow'+label,(0,0,-.25),arm)
  sphere('Bracer',(0,0,-.105),(.085,.085,.14),leather,elbow)
  sphere('Glove',(0,-.01,-.23),(.081,.075,.095),edge,elbow)
  empty('HandSocket'+label,(0,0,-.24),elbow)
  arms.append((arm,elbow))
  leg=empty('Leg'+label,(side*.125,0,0),hips)
  sphere('Trousers',(0,0,-.20),(.115,.115,.25),linen,leg)
  knee=empty('Knee'+label,(0,0,-.37),leg)
  sphere('Boot shaft',(0,0,-.17),(.095,.095,.21),leather,knee)
  box('Boot',(0,-.068,-.325),(.18,.31,.15),leather,knee)
  ring('Boot cuff',(0,0,-.06),.10,.10,.022,edge,knee)
  for z in [-.19,-.24]:
   tube('Boot lace',[(-.065,-.077,z),(.065,-.077,z-.025)],.009,edge,knee)
  legs.append((leg,knee))
 for n,loc in [('SackShoulderR',(.24,.14,.39)),('SackShoulderL',(-.24,.14,.39)),('SackHands',(0,-.25,.12))]:empty(n,loc,body)
 if role=='guard':
  sphere('Reinforced shoulder',(-.25,0,.34),(.15,.17,.12),leather,body)
  sphere('Reinforced shoulder',(.25,0,.34),(.15,.17,.12),leather,body)
 if role=='looter':box('Cargo roll',(0,.21,.22),(.42,.15,.16),edge,body)
 batch_rigid_meshes()
 # Independent sack is attached by runtime at the named socket.
 animated=[hips,body,head]+[o for pair in arms+legs for o in pair]
 for clip in ['Idle','Walk','Run','Lift','Place','Rummage','Surprise']:
  for frame in range(1,25):
   t=(frame-1)/24*math.tau;step=math.sin(t)
   for o in animated:o.rotation_euler=(0,0,0)
   if clip in ['Walk','Run']:
    k=1 if clip=='Walk' else 1.55
    body.rotation_euler.x=.16*k;body.rotation_euler.y=.06*step
    hips.rotation_euler.z=.08*step
    for i,(leg,knee) in enumerate(legs):
     s=1 if i else -1;leg.rotation_euler.x=s*step*.52*k;knee.rotation_euler.x=-max(0,-s*step)*.28*k
    for i,(arm,elbow) in enumerate(arms):
     arm.rotation_euler.x=(.65 if i else .23)+(1 if i else -1)*step*.12
     elbow.rotation_euler.x=.48 if i else .12
   elif clip in ['Lift','Place','Rummage']:
    v=(1-math.cos(t))/2
    body.rotation_euler.x=.50*v
    for arm,elbow in arms:arm.rotation_euler.x=.9*v;elbow.rotation_euler.x=.55*v
    head.rotation_euler.x=.2*v
   elif clip=='Surprise':
    body.rotation_euler.x=-.22*max(0,step);head.rotation_euler.z=.35*step
   else:
    body.rotation_euler.x=.13+.018*step;head.rotation_euler.z=.28*step
    arms[1][0].rotation_euler.x=.65;arms[1][1].rotation_euler.x=.48
   for o in animated:o.keyframe_insert(data_path='rotation_euler',frame=frame)
  for o in animated:
   ad=o.animation_data;action=ad.action;action.name=clip+'_'+o.name
   track=ad.nla_tracks.new();track.name=clip;track.strips.new(clip,1,action);ad.action=None
 bpy.context.scene.frame_set(1)
 export(role)
for name,fill,col in [('sack-empty',.22,(.43,.29,.14)),('sack-partial',.68,(.48,.33,.17)),('sack-full',1.18,(.50,.34,.16))]:
 setup()
 cloth=mat('Woven burlap',col);seam=mat('Twisted hemp',(.24,.14,.065));patch=mat('Mended cloth',(.32,.19,.08))
 pivot=empty('CargoRoot');sack(pivot,fill,cloth,seam,patch)
 export(name)
