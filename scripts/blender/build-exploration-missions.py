"""Build original HexLand fish shoals and island spice markets."""
import bpy,math,random
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[2]
src=root/'assets/blender/exploration';out=root/'apps/web/public/assets/exploration'
src.mkdir(parents=True,exist_ok=True);out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.context.preferences.filepaths.save_version=0
rng=random.Random(325)
colors={'Sea silver':(.42,.69,.68),'Blue back':(.06,.30,.39),'Fin gold':(.83,.53,.15),
 'Eye':(.04,.08,.08),'Sandstone':(.67,.52,.32),'Oak':(.31,.14,.055),'Timber':(.55,.28,.10),
 'Canvas':(.75,.35,.13),'Saffron':(.90,.56,.09),'Leaf':(.25,.43,.19),'Linen':(.83,.72,.48)}
mats={}
for name,c in colors.items():
 m=bpy.data.materials.new(name);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*c,1);bs.inputs['Roughness'].default_value=.7
 mats[name]=m
def mesh(name,v,f,mat):
 me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update()
 o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);o.data.materials.append(mats[mat]);return o
def box(name,loc,dim,mat):
 bpy.ops.mesh.primitive_cube_add(location=loc);o=bpy.context.object;o.name=name;o.scale=tuple(d/2 for d in dim)
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.data.materials.append(mats[mat]);be=o.modifiers.new('Soft edges','BEVEL');be.width=min(dim)*.12;be.segments=2
 bpy.ops.object.modifier_apply(modifier=be.name);return o
def ball(name,loc,scale,mat):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,location=loc);o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(mats[mat])
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 for p in o.data.polygons:p.use_smooth=True
 return o
def beam(a,b,r,mat):
 v=Vector(b)-Vector(a);o=box('Timber joint',(Vector(a)+Vector(b))/2,(r*2,r*2,v.length),mat)
 o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
def export(name):
 objects=list(bpy.context.scene.objects)
 bpy.ops.wm.save_as_mainfile(filepath=str(src/(name+'.blend')))
 groups={}
 for o in objects:
  if o.type=='MESH':groups.setdefault(o.data.materials[0].name,[]).append(o)
 for mat,parts in groups.items():
  bpy.ops.object.select_all(action='DESELECT')
  for o in parts:o.select_set(True)
  bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join()
  parts[0].name=name+' '+mat
 bpy.ops.object.select_all(action='SELECT')
 bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_format='GLB',use_selection=True)
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
# Bodies are lofted, with a dark dorsal surface, forked tails and small fins.
for i,(x,y,angle) in enumerate([(-.35,.08,.2),(.03,.31,-.25),(.29,.02,.05),(-.10,-.24,.35),(.38,-.30,-.2)]):
 before=set(bpy.context.scene.objects)
 rings=[(-.15,.014,.018),(-.09,.055,.058),(.01,.070,.073),(.10,.050,.056),(.15,.015,.025)]
 v=[]
 for xx,w,h in rings:
  for j in range(10):
   a=math.tau*j/10;v.append((xx,w*math.cos(a),h*math.sin(a)))
 f=[(k*10+j,k*10+(j+1)%10,(k+1)*10+(j+1)%10,(k+1)*10+j) for k in range(4) for j in range(10)]
 mesh('Lofted fish',v,f,'Sea silver')
 mesh('Dorsal fin',[(-.07,0,.05),(.03,0,.07),(-.035,0,.14)],[(0,1,2)],'Blue back')
 mesh('Forked tail',[(-.13,0,0),(-.24,0,.09),(-.21,0,0),(-.24,0,-.09)],[(0,1,2),(0,2,3)],'Fin gold')
 for side in [-1,1]:
  ball('Eye',(.105,side*.038,.022),(.018,.012,.018),'Eye')
  mesh('Pectoral fin',[(.01,side*.055,0),(-.06,side*.11,-.02),(-.04,side*.05,-.03)],[(0,1,2)],'Fin gold')
 parts=set(bpy.context.scene.objects)-before
 from mathutils import Matrix
 transform=Matrix.Translation((x,y,0))@Matrix.Rotation(angle,4,'Z')
 for o in parts:o.matrix_world=transform@o.matrix_world
export('fish-shoal')
# Independent coastal market platform, with an open stall and planted terraces.
box('Stone footing',(0,0,.035),(.83,.66,.07),'Sandstone')
for i in range(7):
 for j in range(5):
  box('Paving',(-.35+i*.116,-.26+j*.13,.08),(.108,.12,.035),'Sandstone')
for x in [-.32,.08]:
 for y in [-.18,.17]:beam((x,y,.10),(x,y,.49),.018,'Oak')
for y in [-.18,.17]:beam((-.34,y,.48),(.10,y,.48),.022,'Timber')
for i in range(8):
 x=-.36+i*.062
 mesh('Woven canopy',[(x,-.22,.50),(x+.062,-.22,.50),(x+.062,.20,.56),(x,.20,.56)],[(0,1,2,3)],'Canvas' if i%2 else 'Linen')
box('Trade counter',(-.12,-.12,.22),(.39,.13,.08),'Timber')
for i in range(5):
 ball('Spice basket',(-.27+i*.075,-.12,.28),(.04,.04,.035),'Saffron')
for x,y in [(.25,-.16),(.25,.02),(.25,.20)]:
 ball('Tied sack',(x,y,.19),(.10,.085,.12),'Linen')
 box('Sack tie',(x,y,.30),(.055,.05,.025),'Oak')
for x,y in [(-.26,.28),(-.04,.28)]:
 box('Planter',(x,y,.14),(.16,.10,.09),'Timber')
 for k in range(3):ball('Herbs',(x-.05+k*.05,y,.21),(.045,.042,.065),'Leaf')
export('spice-market')
