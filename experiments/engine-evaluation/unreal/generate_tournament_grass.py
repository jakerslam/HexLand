"""Build a small reusable grass patch for the isolated environment."""
import bpy, math, random, os
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
rng=random.Random(84)
v=[]; f=[]
for _ in range(900):
    x=rng.uniform(-3,3); y=rng.uniform(-3,3)
    edge=max(abs(x),abs(y))/3
    if rng.random()>min(1,(1-edge)*3): continue
    for j in range(4):
        a=rng.uniform(0,math.tau); dx=math.cos(a)*.026; dy=math.sin(a)*.026
        h=rng.uniform(.10,.32); i=len(v)
        v.extend([(x-dx,y-dy,-.12),(x+dx,y+dy,-.12),(x+dx*4,y+dy*4,h)])
        f.append((i,i+1,i+2))
m=bpy.data.meshes.new('Grass tufts'); m.from_pydata(v,[],f); m.update()
o=bpy.data.objects.new('GrassPatch',m); bpy.context.collection.objects.link(o)
o.select_set(True); bpy.context.view_layer.objects.active=o
# Optional editable master alongside the runtime export.
if os.environ.get('HEX_TOURNAMENT_BLEND'):
    bpy.ops.wm.save_as_mainfile(filepath=os.environ['HEX_TOURNAMENT_BLEND'])
bpy.ops.export_scene.fbx(filepath=os.environ['HEX_TOURNAMENT_FBX'],use_selection=True,axis_forward='-Y',axis_up='Z')
