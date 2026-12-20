"""Generate reusable low woodland foliage and stone patches."""
import bpy, random, math, os
from pathlib import Path
root=Path('experiments/engine-evaluation/unreal/tournament').resolve()
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
rng=random.Random(712)
verts=[]; faces=[]
def leaf(x,y,z,angle,length,width,rise):
    dx=math.cos(angle);dy=math.sin(angle);nx=-dy;ny=dx
    i=len(verts)
    verts.extend([(x,y,z),(x+dx*length*.45+nx*width,y+dy*length*.45+ny*width,z+rise*.75),
                  (x+dx*length*.52,y+dy*length*.52,z+rise*.84),
                  (x+dx*length*.45-nx*width,y+dy*length*.45-ny*width,z+rise*.75),
                  (x+dx*length,y+dy*length,z+rise)])
    faces.extend([(i,i+1,i+2),(i,i+2,i+3),(i+1,i+4,i+2),(i+2,i+4,i+3)])
for _ in range(28):
    x=rng.uniform(-1.3,1.3); y=rng.uniform(-1.3,1.3)
    if x*x+y*y>1.7: continue
    for k in range(6):
        a=k*math.tau/6+rng.uniform(-.2,.2)
        leaf(x,y,-.045,a,rng.uniform(.13,.32),.024,rng.uniform(.12,.30))
for x,y in [(-.7,.4),(.6,-.3),(0,.8)]:
    for j in range(6):
        a=j*math.tau/6
        for k in range(1,6):
            t=k/6; xx=x+math.cos(a)*t*.44; yy=y+math.sin(a)*t*.44
            zz=.06+.32*math.sin(t*1.8)
            for side in [-1,1]:
                leaf(xx,yy,zz,a+side*1.0,.13*(1-t*.55),.027,.04)
mesh=bpy.data.meshes.new('Low leaves and fern fronds')
mesh.from_pydata(verts,[],faces); mesh.update()
obj=bpy.data.objects.new('WoodlandUnderstory',mesh);bpy.context.collection.objects.link(obj)
obj.select_set(True);bpy.context.view_layer.objects.active=obj
bpy.ops.wm.save_as_mainfile(filepath=str(root/'masters/WoodlandUnderstory.blend'))
bpy.ops.export_scene.fbx(filepath=str(root/'WoodlandUnderstory.fbx'),use_selection=True,axis_forward='-Y',axis_up='Z')
bpy.ops.object.select_all(action='DESELECT')
stones=[]
for x,y,s in [(-.6,0,.27),(.2,.2,.19),(.55,-.3,.12),(-.15,-.5,.14)]:
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=s,location=(x,y,-s*.22))
    o=bpy.context.object
    for v in o.data.vertices:
        v.co*=rng.uniform(.85,1.16)
        v.co.z*=.65
    stones.append(o)
for o in stones:o.select_set(True)
bpy.context.view_layer.objects.active=stones[0]
bpy.ops.object.join()
obj=bpy.context.object;obj.name='WoodlandStoneCluster'
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'masters/WoodlandStones.blend'))
bpy.ops.export_scene.fbx(filepath=str(root/'WoodlandStones.fbx'),use_selection=True,axis_forward='-Y',axis_up='Z')
