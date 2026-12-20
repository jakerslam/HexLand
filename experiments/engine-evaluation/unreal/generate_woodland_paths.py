"""Generate continuous terrain-following path ribbons for the woodland study."""
import bpy, math, os
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
def height(x,y):
    coast=145+22*math.sin(y/44)+8*math.sin(y/17)
    shore=max(-1,min(1,min((coast-x)/20,(x+220+12*math.sin(y/32))/24,(175-abs(y))/24)))
    mountain=48*math.exp(-((x+143)/48)**2-((y-90)/54)**2)*(1+0.13*math.sin(x/8+y/13)*math.cos(y/10)+0.05*math.sin(x/3-y/5))
    hills=3*math.sin(x/25)*math.cos(y/29)+1.4*math.sin(x/13+y/19)
    river=abs(x-(25-1.1252677*y-.00365459*y*y))
    channel=max(0,1-river/9) if -165<y<110 else 0
    return -4+(8+hills+mountain)*max(0,shore)-7*channel if shore>0 else -4+shore*8
roads=[((-105,45),(-35,-12)),((-35,-12),(105,-32)),((-35,-12),(-73,-47)),((-73,-47),(-53,-77))]
verts=[]; faces=[]; colors=[]
for road,(a,b) in enumerate(roads):
    dx=b[0]-a[0]; dy=b[1]-a[1]; length=math.hypot(dx,dy)
    nx=-dy/length; ny=dx/length
    steps=math.ceil(length/.65)
    start=len(verts)
    for i in range(steps+1):
        t=i/steps; x=a[0]+dx*t; y=a[1]+dy*t
        bend=.38*math.sin(t*math.pi*4+road)*math.sin(t*math.pi)
        width=1.6+.22*math.sin(t*32+road)+.1*math.sin(t*79)
        for side in [-1,-.75,-.35,0,.35,.75,1]:
            xx=x+nx*(side*width+bend); yy=y+ny*(side*width+bend)
            z=height(xx,yy)+.085
            verts.append((xx,yy,z))
            edge=max(0,(abs(side)-.4)/.6)
            noise=.025*math.sin(xx*3.1+yy*4.3)
            colors.append((.30*(1-edge)+.19*edge+noise,.20*(1-edge)+.27*edge+noise,.09*(1-edge)+.08*edge+noise*.4,1))
        if i:
            for j in range(6):
                k=start+(i-1)*7+j
                faces.extend([(k,k+7,k+8),(k,k+8,k+1)])
mesh=bpy.data.meshes.new('Continuous worn paths')
mesh.from_pydata(verts,[],faces); mesh.update()
obj=bpy.data.objects.new('Continuous worn paths',mesh)
bpy.context.collection.objects.link(obj)
attr=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
for item,c in zip(attr.data,colors): item.color=c
for p in mesh.polygons:p.use_smooth=True
obj.select_set(True); bpy.context.view_layer.objects.active=obj
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('experiments/engine-evaluation/unreal/tournament/masters/WoodlandPaths.blend'))
bpy.ops.export_scene.fbx(filepath=os.path.abspath('experiments/engine-evaluation/unreal/tournament/WoodlandPaths.fbx'),use_selection=True,axis_forward='-Y',axis_up='Z')
