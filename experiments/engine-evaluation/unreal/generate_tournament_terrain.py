"""Run with Blender in background to generate the tournament island terrain FBX."""
import bpy, math, os
from mathutils import Vector
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
def height(x,y):
    coast = 145 + 22*math.sin(y/44) + 8*math.sin(y/17)
    shore = min((coast-x)/20, (x+220+12*math.sin(y/32))/24, (175-abs(y))/24)
    shore = max(-1,min(1,shore))
    mountain=48*math.exp(-((x+143)/48)**2-((y-90)/54)**2)*(1+0.13*math.sin(x/8+y/13)*math.cos(y/10)+0.05*math.sin(x/3-y/5))
    hills = 3*math.sin(x/25)*math.cos(y/29)+1.4*math.sin(x/13+y/19)
    river = abs(x-(25-1.1252677*y-.00365459*y*y))
    channel = max(0,1-river/9) if -165<y<110 else 0
    return -4 + (8+hills+mountain)*max(0,shore) - 7*channel if shore>0 else -4+shore*8
verts=[]; faces=[]; mids=[]
nx,ny=181,151
for j in range(ny):
    y=-200+j*400/(ny-1)
    for i in range(nx):
        x=-250+i*450/(nx-1)
        verts.append((x,y,height(x,y)))
for j in range(ny-1):
    for i in range(nx-1):
        a=j*nx+i
        faces.extend([(a,a+1,a+nx+1),(a,a+nx+1,a+nx)])
        x,y,z=verts[a]
        mat=3 if z<1.2 else 2 if z>20 else 1 if z>12 else 0
        mids.extend([mat,mat])
mesh=bpy.data.meshes.new('Tournament island terrain')
mesh.from_pydata(verts,[],faces)
mesh.update()
obj=bpy.data.objects.new('TournamentTerrain',mesh)
bpy.context.collection.objects.link(obj)
for name,color in [('Meadow',(0.20,0.34,0.105,1)),('Highland',(0.16,0.26,0.09,1)),('Rock',(0.29,0.27,0.22,1)),('Sand',(0.56,0.42,0.23,1))]:
    m=bpy.data.materials.new(name); m.diffuse_color=color; mesh.materials.append(m)
for p,idx in zip(mesh.polygons,mids):
    p.material_index=idx; p.use_smooth=True
bpy.context.view_layer.objects.active=obj
obj.select_set(True)
# Optional editable master alongside the runtime export.
if os.environ.get('HEX_TOURNAMENT_BLEND'):
    bpy.ops.wm.save_as_mainfile(filepath=os.environ['HEX_TOURNAMENT_BLEND'])
bpy.ops.export_scene.fbx(filepath=os.environ.get('HEX_TOURNAMENT_FBX','/tmp/HexTournamentTerrain.fbx'),use_selection=True,apply_unit_scale=True,axis_forward='-Y',axis_up='Z')
