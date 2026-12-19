"""Create the HexLand reef fish, oriented along +X, with Z up."""
import bpy, math
from pathlib import Path
root=Path(__file__).resolve().parents[2]
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
bpy.context.preferences.filepaths.save_version=0
def material(name,color):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
 m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*color,1)
 m.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.58
 m.use_backface_culling=False
 return m
silver=material('Pearl silver',(.36,.66,.62))
back=material('Lagoon blue',(.045,.24,.29))
fin=material('Amber fins',(.77,.42,.09))
eye=material('Obsidian eyes',(.018,.035,.035))
def mesh(name,verts,faces,mat):
 data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update()
 obj=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(obj);obj.data.materials.append(mat);return obj
rings=[(-.20,.012,.018),(-.15,.025,.035),(-.08,.057,.072),(.01,.073,.084),(.10,.064,.070),(.17,.034,.043),(.19,.004,.008)]
verts=[(x,w*math.cos(j*math.tau/12),h*math.sin(j*math.tau/12)) for x,w,h in rings for j in range(12)]
faces=[(i*12+j,i*12+(j+1)%12,(i+1)*12+(j+1)%12,(i+1)*12+j) for i in range(len(rings)-1) for j in range(12)]
body=mesh('Curved pearl body',verts,faces,silver);body.data.materials.append(back)
for p in body.data.polygons:
 p.use_smooth=True
 if p.center.z> .043:p.material_index=1
mesh('Forked caudal fin',[(-.18,0,0),(-.31,0,.105),(-.26,0,0),(-.31,0,-.10)],[(0,1,2),(0,2,3)],fin)
mesh('Dorsal sail',[(-.13,0,.045),(-.08,0,.145),(.025,0,.08),(.08,0,.058)],[(0,1,2),(0,2,3)],back)
for side in (-1,1):
 mesh('Pectoral fin',[(.05,side*.055,0),(-.075,side*.14,-.035),(-.035,side*.045,-.045)],[(0,1,2)],fin)
 bpy.ops.mesh.primitive_uv_sphere_add(segments=10,ring_count=6,radius=1,location=(.135,side*.047,.024))
 o=bpy.context.object;o.name='Eye';o.scale=(.018,.012,.018);o.data.materials.append(eye)
 for p in o.data.polygons:p.use_smooth=True
src=root/'assets/blender/aquatic';out=root/'apps/web/public/assets/aquatic'
src.mkdir(parents=True,exist_ok=True);out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(src/'reef-fish.blend'))
bpy.ops.export_scene.gltf(filepath=str(out/'reef-fish.glb'),export_format='GLB',export_yup=True)
