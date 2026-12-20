"""Generate a reusable, stylized field mesh for the isolated tournament."""
import bpy, math, random, os
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
rng=random.Random(47)
verts=[]; faces=[]; material_ids=[]
def blade(x,y,z,h,angle,width,mat):
    dx=math.cos(angle)*width; dy=math.sin(angle)*width
    i=len(verts)
    verts.extend([(x-dx,y-dy,z),(x+dx,y+dy,z),(x+dx*0.7,y+dy*0.7,z+h)])
    faces.append((i,i+1,i+2)); material_ids.append(mat)
for row in range(37):
    for col in range(43):
        x=(row-18)*0.42+rng.uniform(-.06,.06)
        y=(col-21)*0.37+rng.uniform(-.06,.06)
        h=rng.uniform(.52,.86)
        for a in (0,2.1,4.2):
            blade(x,y,0,h*rng.uniform(.65,1),a+rng.random()*.4,.045,rng.choice([0,0,1]))
        blade(x,y,h*.72,h*.29,1.4,.085,2)
mesh=bpy.data.meshes.new('Wheat rows')
mesh.from_pydata(verts,[],faces); mesh.update()
obj=bpy.data.objects.new('WheatRows',mesh); bpy.context.collection.objects.link(obj)
for name,rgb in [('Stem',(0.30,0.34,0.055,1)),('Leaf',(0.44,0.37,0.065,1)),('Ear',(0.66,0.43,0.09,1))]:
    m=bpy.data.materials.new(name); m.diffuse_color=rgb; m.use_nodes=True
    m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=rgb
    mesh.materials.append(m)
for p,i in zip(mesh.polygons,material_ids): p.material_index=i
obj.select_set(True); bpy.context.view_layer.objects.active=obj
# Optional editable master alongside the runtime export.
if os.environ.get('HEX_TOURNAMENT_BLEND'):
    bpy.ops.wm.save_as_mainfile(filepath=os.environ['HEX_TOURNAMENT_BLEND'])
bpy.ops.export_scene.fbx(filepath=os.environ['HEX_TOURNAMENT_FBX'],use_selection=True,axis_forward='-Y',axis_up='Z')
