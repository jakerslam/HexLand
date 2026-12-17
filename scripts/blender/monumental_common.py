"""Author the Beacon of Tides. Run with Blender -b -P this file."""
import bpy, math, random, json, struct, zlib
from pathlib import Path
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[2]
SOURCE=ROOT/'assets/blender/monuments'
OUT=ROOT/'apps/web/public/assets/monuments'
SOURCE.mkdir(parents=True,exist_ok=True); OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
    if c.name!='Collection': bpy.data.collections.remove(c)
scene=bpy.context.scene
rng=random.Random(6182)

# Original seamless, low-contrast mineral and timber grain maps, packed in the master.
def png(path, size, kind):
    raw=bytearray()
    for y in range(size):
        raw.append(0)
        for x in range(size):
            a=math.tau*x/size;b=math.tau*y/size
            noise=(math.sin(a*5+math.sin(b*3))*2+math.cos(a*9-b*7)*1.2+
                   math.sin(a*21+b*17)*.6+math.cos(a*31-b*23)*.4)
            if kind=='wood':
                noise+=5*math.sin(b*27+2*math.sin(a*3)+math.sin(a*7))
                base=(132,81,42)
            else:
                noise+=2.5*math.sin(a*3+b*2)
                base=(205,185,142)
            raw.extend(max(0,min(255,round(c+noise))) for c in base)
    def chunk(t,d):
        return struct.pack('!I',len(d))+t+d+struct.pack('!I',zlib.crc32(t+d)&0xffffffff)
    path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('!2I5B',size,size,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(raw,9))+chunk(b'IEND',b''))
for kind in ['stone','wood']: png(OUT/(kind+'-grain.png'),128,kind)
mats={}
def material(name,color,rough=.8,metal=0,emission=0,texture=None,alpha=1):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,alpha);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,alpha)
    p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    p.inputs['Alpha'].default_value=alpha
    if emission:
        p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=emission
    if texture:
        im=bpy.data.images.load(str(OUT/(texture+'-grain.png')),check_existing=True);im.pack()
        n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=im
        m.node_tree.links.new(n.outputs['Color'],p.inputs['Base Color'])
    if alpha<1: m.surface_render_method='DITHERED'
    mats[name]=m;return m
stone=material('Beacon limestone',(.65,.52,.32),texture='stone')
light=material('Beacon cut stone',(.78,.66,.42))
dark=material('Beacon basalt',(.22,.21,.16))
warm=material('Beacon warm stone',(.56,.41,.24))
wood=material('Beacon oak',(.29,.14,.055),texture='wood')
trim=material('Beacon dark oak',(.18,.08,.03))
copper=material('Beacon patinated copper',(.12,.36,.30),.54,.45)
copperLight=material('Beacon copper highlight',(.135,.375,.315),.58,.35)
bronze=material('Beacon bronze',(.62,.37,.10),.4,.65)
glass=material('Beacon glass',(.17,.55,.57),.18,.20,alpha=.48)
lamp=material('Beacon lamp',(.98,.57,.15),.3,.05,3)
beamMat=material('Beacon beam',(.98,.69,.30),.5,0,1,alpha=.12)
window=material('Beacon windows',(.17,.37,.37),.26,.2)
herald=material('Beacon heraldry',(.13,.36,.65),.8)
canvas=material('Beacon scaffold',(.47,.26,.10))
collection=None
def group(name):
    global collection
    collection=bpy.data.collections.new(name);scene.collection.children.link(collection)
def attach(o,name,mat=None):
    for c in list(o.users_collection):c.objects.unlink(o)
    collection.objects.link(o);o.name=name
    if mat:o.data.materials.append(mat)
    return o
def bevel(o,amount):
    if amount:
        mod=o.modifiers.new('Hand-cut edges','BEVEL');mod.width=amount;mod.segments=1
        bpy.context.view_layer.objects.active=o;o.select_set(True)
        bpy.ops.object.modifier_apply(modifier=mod.name);o.select_set(False)
    return o
def box(name,loc,dim,mat,edge=.012):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object
    o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    attach(o,name,mat);return bevel(o,edge)
def cone(name,loc,r1,r2,h,mat,n=16):
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r1,radius2=r2,depth=h,location=loc)
    return attach(bpy.context.object,name,mat)
def rod(name,a,b,r,mat):
    v=Vector(b)-Vector(a);o=cone(name,(Vector(a)+Vector(b))/2,r,r,v.length,mat,7)
    o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return o
def poly(name,verts,faces,mat):
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    uv=me.uv_layers.new(name='Surface')
    for face in me.polygons:
        axis=max(range(3),key=lambda i:abs(face.normal[i]))
        axes=[i for i in range(3) if i!=axis]
        for li in face.loop_indices:
            co=me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv=(co[axes[0]]*1.7,co[axes[1]]*1.7)
    o=bpy.data.objects.new(name,me);collection.objects.link(o);o.data.materials.append(mat);return o
def ring(name,x,y,z,r,thick,h,mat,n=24):
    verts=[];faces=[]
    for i in range(n):
        a=math.tau*i/n
        for rr,zz in [(r-thick,z-h/2),(r,z-h/2),(r,z+h/2),(r-thick,z+h/2)]:
            verts.append((x+rr*math.cos(a),y+rr*math.sin(a),zz))
    for i in range(n):
        for j in range(4):faces.append((i*4+j,((i+1)%n)*4+j,((i+1)%n)*4+(j+1)%4,i*4+(j+1)%4))
    return poly(name,verts,faces,mat)
def sector(name,x,y,z0,z1,r0,r1,a0,a1,mat):
    # Subdivide curved ashlar faces so their chords stay outside the structural core.
    verts=[];faces=[];segments=3
    for i in range(segments+1):
        a=a0+(a1-a0)*i/segments
        for rr,zz in [(r0-.035,z0),(r0,z0),(r1,z1),(r1-.035,z1)]:
            verts.append((x+rr*math.cos(a),y+rr*math.sin(a),zz))
    faces.extend([(3,2,1,0),tuple(segments*4+j for j in range(4))])
    for i in range(segments):
        for j in range(4):
            faces.append((i*4+j,(i+1)*4+j,(i+1)*4+(j+1)%4,i*4+(j+1)%4))
    return poly(name,verts,faces,mat)
def roof(x,y,z,w,d,h):
    # A solid gable with individually staggered tile courses.
    poly('Gable roof',[(x-w,y-d,z),(x+w,y-d,z),(x+w,y+d,z),(x-w,y+d,z),(x,y-d,z+h),(x,y+d,z+h)],
         [(0,1,4),(1,2,5,4),(2,3,5),(3,0,4,5)],copper)
    for side in [-1,1]:
        for row in range(5):
            t0=row/5;t1=(row+1)/5
            for col in range(7):
                ya=y-d+2*d*col/7;yb=y-d+2*d*(col+1)/7
                xa=x+side*w*(1-t0);xb=x+side*w*(1-t1)
                za=z+h*t0+.012;zb=z+h*t1+.012
                poly('Copper roof course',[(xa,ya,za),(xa,yb-.007,za),(xb,yb-.007,zb),(xb,ya,zb)],[(0,1,2,3)],copper if (col+row)%4 else copperLight)
    rod('Ridge cap',(x,y-d,z+h+.02),(x,y+d,z+h+.02),.025,bronze)
def cottage(x,y,z,w,d):
    box('Stone cottage footing',(x,y,z+.06),(w+.08,d+.08,.12),dark)
    box('Keeper plaster',(x,y,z+.26),(w,d,.36),light)
    roof(x,y,z+.44,w*.60,d*.59,.26)
    box('Oak door',(x,y-d/2-.012,z+.20),(.14,.035,.28),trim)
    box('Door lintel',(x,y-d/2-.02,z+.35),(.19,.05,.045),stone)
    for dx in [-.23,.23]:
        box('Window frame',(x+dx*w/.7,y-d/2-.018,z+.29),(.14,.045,.16),trim)
        box('Window pane',(x+dx*w/.7,y-d/2-.045,z+.29),(.105,.015,.12),window,.004)
        box('Mullion',(x+dx*w/.7,y-d/2-.057,z+.29),(.014,.015,.13),bronze,.002)
    box('Chimney',(x+w*.29,y+d*.2,z+.66),(.12,.13,.30),warm)
    box('Chimney cap',(x+w*.29,y+d*.2,z+.82),(.16,.17,.045),stone)
def pivot(name,loc):
    o=bpy.data.objects.new(name,None);collection.objects.link(o);o.location=loc;o.empty_display_size=.08;return o
def parent(o,p):
    o.parent=p;o.matrix_parent_inverse=p.matrix_world.inverted()

def scaffold(x,y,top):
    for dx in [-.44,.44]:
        for dy in [-.44,.44]:
            rod('Scaffold upright',(x+dx,y+dy,.24),(x+dx,y+dy,top+.13),.025,canvas)
    for z in [.42,top*.65,top]:
        for dy in [-.44,.44]:
            rod('Scaffold ledger',(x-.46,y+dy,z),(x+.46,y+dy,z),.022,canvas)
        for dx in [-.44,.44]:
            rod('Scaffold ledger',(x+dx,y-.46,z),(x+dx,y+.46,z),.022,canvas)
    rod('Scaffold brace',(x-.44,y-.44,.4),(x+.44,y-.44,top),.018,trim)
