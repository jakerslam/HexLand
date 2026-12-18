"""Original Cities & Knights architecture. Blender -b -P scripts/blender/build-cities-architecture.py."""
import sys,math,json,os
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from monumental_common import *
import monumental_common as common
import bmesh
OUT=ROOT/'apps/web/public/assets/cities-knights/models'
SRC=ROOT/'assets/blender/cities-knights'
OUT.mkdir(parents=True,exist_ok=True);SRC.mkdir(parents=True,exist_ok=True)
bpy.context.preferences.filepaths.save_version=0
# Original material family, with named ownership and category accents.
ochre=material('Trade ochre',(.66,.36,.065))
blue=material('Politics enamel',(.09,.23,.42))
green=material('Science verdigris',(.11,.36,.25))
owner=material('Ownership cloth',(.13,.36,.65))
plaster=material('Ivory plaster',(.80,.68,.45))
tile=material('Terracotta tiles',(.48,.15,.075))
shadow=material('Window shadow',(.065,.11,.13))
brass=bronze
ashlar=[stone,light,warm]
rng.seed(20261217)
collections={}
# Direct mesh construction keeps the editable library inexpensive to generate.
mesh_cache={}
shades_cache={}
def obj_mesh(name,mesh,loc):
    o=bpy.data.objects.new(name,mesh);common.collection.objects.link(o);o.location=loc;return o
def box(name,loc,dim,mat,edge=.012):
    key=('box',tuple(round(v,5) for v in dim),round(edge,4),mat.name)
    if key not in mesh_cache:
        bm=bmesh.new();bmesh.ops.create_cube(bm,size=1)
        for v in bm.verts:
            for i in range(3):v.co[i]*=dim[i]
        if edge:bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(edge,min(dim)*.35),segments=2,affect='EDGES')
        bm.normal_update();me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free();me.materials.append(mat);mesh_cache[key]=me
    return obj_mesh(name,mesh_cache[key],loc)
def cone(name,loc,r1,r2,h,mat,n=16):
    key=('cone',round(r1,5),round(r2,5),round(h,5),n,mat.name)
    if key not in mesh_cache:
        v=[(r*math.cos(math.tau*i/n),r*math.sin(math.tau*i/n),z) for r,z in [(r1,-h/2),(r2,h/2)] for i in range(n)]
        f=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
        me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update();me.materials.append(mat);mesh_cache[key]=me
    return obj_mesh(name,mesh_cache[key],loc)
def rod(name,a,b,r,mat):
    v=Vector(b)-Vector(a);o=cone(name,(Vector(a)+Vector(b))/2,r,r,v.length,mat,7)
    o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return o
def start(name):
    group(name);collections[name]=collection if False else bpy.data.collections[name]
def floor(w=1.65,d=1.35):
    box('Basalt footing',(0,0,.055),(w+.08,d+.08,.11),dark,.028)
    box('Dressed paving',(0,0,.13),(w,d,.09),stone,.018)
def gable(x,y,z,w,d,h,roofmat):
    poly('Roof shell',[(x-w/2,y-d/2,z),(x+w/2,y-d/2,z),(x+w/2,y+d/2,z),(x-w/2,y+d/2,z),(x,y-d/2,z+h),(x,y+d/2,z+h)],[(0,1,4),(1,2,5,4),(2,3,5),(3,0,4,5)],roofmat)
    shades={}
    if roofmat.name not in shades_cache:
        for factor in [.82,1.06]:
            shade=roofmat.copy();shade.name=roofmat.name+' tile '+str(factor)
            bs=shade.node_tree.nodes.get('Principled BSDF')
            color=bs.inputs['Base Color'].default_value
            bs.inputs['Base Color'].default_value=tuple(min(1,c*factor) for c in color[:3])+(1,)
            shades[factor]=shade
        shades_cache[roofmat.name]=shades
    shades=shades_cache[roofmat.name]
    for side in [-1,1]:
        for row in range(6):
            for col in range(7):
                t0=row/6;t1=(row+1)/6
                ya=y-d/2+col*d/7;yb=ya+d/7-.006
                xa=x+side*w/2*(1-t0);xb=x+side*w/2*(1-t1)
                za=z+h*t0+.018;zb=z+h*t1+.018
                mat=shades[.82] if (row*7+col)%5==0 else shades[1.06] if (row+col)%4==0 else roofmat
                poly('Glazed shingle',[(xa,ya,za),(xa,yb,za),(xb,yb,zb),(xb,ya,zb),
                     (xa,ya,za-.018),(xa,yb,za-.018)],[(0,1,2,3),(4,5,1,0)],mat)
        rod('Eaves gutter',(x+side*w/2,y-d/2,z+.012),(x+side*w/2,y+d/2,z+.012),.018,trim)
    for yy in [y-d/2-.009,y+d/2+.009]:
        rod('Gable trim',(x-w/2,yy,z),(x,yy,z+h),.022,trim)
        rod('Gable trim',(x,yy,z+h),(x+w/2,yy,z),.022,trim)
        rod('Gable tie',(x-w/2,yy,z),(x+w/2,yy,z),.018,wood)
    rod('Ridge finial',(x,y-d/2-.02,z+h+.02),(x,y+d/2+.02,z+h+.02),.022,brass)
def arch(x,y,z,r,thick,depth,mat):
    for i in range(7):
        a=math.pi*i/7+.008;b=math.pi*(i+1)/7-.008
        v=[]
        for yy in [y-depth/2,y+depth/2]:
            for rr,aa in [(r,a),(r+thick,a),(r+thick,b),(r,b)]:
                v.append((x+rr*math.cos(aa),yy,z+rr*math.sin(aa)))
        poly('Cut arch stone',v,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],light if i==3 else mat)
def hall(x,y,z,w,d,h,roofmat,style=0):
    box('Footing',(x,y,z+.04),(w+.06,d+.06,.08),warm)
    box('Plaster walls',(x,y,z+.08+h/2),(w,d,h),plaster)
    box('Eaves',(x,y,z+.08+h),(w+.07,d+.07,.045),trim)
    gable(x,y,z+.1+h,w+.12,d+.12,w*.42,roofmat)
    front=y-d/2-.017
    box('Door frame',(x,front,z+.08+h*.37),(w*.22,.045,h*.73),trim,.008)
    box('Door',(x,front-.025,z+.08+h*.33),(w*.16,.025,h*.65),wood,.005)
    for dx in [-.32,.32]:
        xx=x+dx*w
        box('Window surround',(xx,front,z+.08+h*.56),(w*.19,.04,h*.40),stone,.005)
        box('Glazed window',(xx,front-.024,z+.08+h*.56),(w*.14,.015,h*.32),shadow,.003)
        box('Window mullion',(xx,front-.035,z+.08+h*.56),(.012,.016,h*.32),light,.002)
        arch(xx,front-.025,z+.08+h*.75,w*.075,.018,.035,stone)
        box('Window sill',(xx,front-.035,z+.08+h*.36),(w*.21,.065,.025),light,.004)
    for side in [-1,1]:
        for yy in [-.25,.25]:
            box('Side window',(x+side*(w/2+.015),y+yy*d,z+.08+h*.56),(.026,d*.19,h*.32),shadow,.003)
    if style:
        for side in [-1,1]:
            rod('Corner timber',(x+side*w*.48,front,z+.09),(x+side*w*.48,front,z+.08+h),.022,trim)
        for i in range(1,4):
            box('Stone course',(x,front+.005,z+.08+h*i/4),(w,.018,.013),warm,.002)
def tower(x,y,z,r,h,roofmat):
    cone('Tower base',(x,y,z+.06),r*1.20,r*1.12,.12,dark,12)
    cone('Tower shaft',(x,y,z+.12+h/2),r,r*.86,h,stone,12)
    for i in range(1,5):
        cone('Dressed course',(x,y,z+.12+h*i/5),r*(1.04-.14*i/5),r*(1.04-.14*i/5),.022,light,12)
    for a in [0,math.pi/2,math.pi,math.pi*1.5]:
        xx=x+math.cos(a)*r*.91;yy=y+math.sin(a)*r*.91
        o=box('Tower slit',(xx,yy,z+.12+h*.72),(.045,.024,h*.21),shadow,.005);o.rotation_euler.z=a-math.pi/2
    cone('Roof rim',(x,y,z+.13+h),r*1.12,r*1.12,.04,brass,12)
    cone('Spire',(x,y,z+.18+h+r*.65),r*1.16,.012,r*1.3,roofmat,12)
    cone('Finial',(x,y,z+.19+h+r*1.3),.025,.008,.06,brass,8)
def banner(x,y,z,mat=owner):
    rod('Banner staff',(x,y,.18),(x,y,z+.07),.018,trim)
    poly('Heraldic cloth',[(x,y,z),(x+.29,y,z-.03),(x+.24,y,z-.20),(x+.12,y,z-.16),(x,y,z-.19)],[(0,1,2,3,4)],mat)
def stall(x,y,z,accent):
    for dx in [-.24,.24]:
        for dy in [-.15,.15]:rod('Stall post',(x+dx,y+dy,z),(x+dx,y+dy,z+.35),.018,wood)
    box('Merchant counter',(x,y,z+.15),(.52,.30,.07),wood)
    poly('Striped awning',[(x-.29,y-.20,z+.34),(x+.29,y-.20,z+.34),(x+.29,y+.20,z+.43),(x-.29,y+.20,z+.43)],[(0,1,2,3)],accent)
    for i in range(4):
        box('Goods',(x-.18+i*.12,y-.04,z+.22),(.085,.12,.075),[warm,brass,canvas,wood][i],.012)
def dome(x,y,z,r,mat):
    cone('Drum',(x,y,z+.08),r,r,.16,stone,16)
    verts=[];faces=[]
    for j in range(7):
        a=math.pi/2*j/6
        for i in range(16):
            b=math.tau*i/16;verts.append((x+r*math.cos(a)*math.cos(b),y+r*math.cos(a)*math.sin(b),z+.16+r*math.sin(a)))
    for j in range(6):
        for i in range(16):faces.append((j*16+i,j*16+(i+1)%16,(j+1)*16+(i+1)%16,(j+1)*16+i))
    poly('Copper dome',verts,faces,mat)
    cone('Dome finial',(x,y,z+.18+r),.03,.008,.09,brass,8)
def aqueduct():
    for x in [-.62,-.21,.21,.62]:
        box('Pier footing',(x,0,.23),(.23,.42,.15),dark)
        box('Pier',(x,0,.46),(.15,.31,.40),stone)
    for x in [-.415,0,.415]:arch(x,0,.60,.14,.07,.32,stone)
    box('Water channel',(0,0,.84),(1.65,.35,.10),stone)
    box('Water',(0,0,.90),(1.57,.20,.025),window)
    for y in [-.16,.16]:box('Channel lip',(0,y,.93),(1.66,.05,.13),light)
def pointed_window(x,y,z,w,h):
    box('Lancet surround',(x,y,z+h*.40),(w+.035,.045,h*.80),light,.006)
    box('Lancet glass',(x,y-.026,z+h*.39),(w,.018,h*.78),window,.003)
    poly('Pointed glass',[(x-w/2,y-.038,z+h*.78),(x+w/2,y-.038,z+h*.78),(x,y-.038,z+h)],[(0,1,2)],window)
    for side in [-1,1]:rod('Carved arch',(x+side*w/2,y-.04,z+h*.78),(x,y-.04,z+h),.012,light)
def bell_tower(x,y,z,roofmat,height=.55):
    box('Bell tower footing',(x,y,z+.035),(.23,.23,.07),stone)
    box('Bell tower shaft',(x,y,z+height*.40),(.18,.18,height*.76),plaster)
    box('Bell chamber cornice',(x,y,z+height*.78),(.23,.23,.05),light)
    for dx in [-.075,.075]:
        for dy in [-.075,.075]:box('Bell chamber post',(x+dx,y+dy,z+height*.91),(.035,.035,height*.25),stone)
    cone('Steeple roof',(x,y,z+height*1.16),.16,.012,height*.34,roofmat,8)
    cone('Steeple finial',(x,y,z+height*1.35),.018,.006,.07,brass,8)
def theater_court(accent):
    box('Stage foundation',(0,.25,.25),(.91,.43,.14),stone)
    box('Stage boards',(0,.25,.33),(.85,.39,.035),wood)
    for x in [-.36,.36]:cone('Stage column',(x,.40,.55),.028,.023,.40,light,10)
    box('Stage canopy',(0,.33,.77),(.90,.42,.06),accent)
    for row in range(3):
        radius=.22+row*.13;z=.20+row*.055
        for i in range(12):
            a=math.pi+math.pi*i/12;b=math.pi+math.pi*(i+1)/12
            poly('Theater seating arc',[(r*math.cos(t),.10+r*math.sin(t),z) for r,t in
                [(radius,a),(radius+.075,a),(radius+.075,b),(radius,b)]],[(0,1,2,3)],light if row%2 else stone)
def improvement(track,level):
    accent={'trade':tile,'politics':blue,'science':green}[track]
    floor()
    if track=='trade':
        if level==1:
            stall(-.38,0,.18,accent);stall(.38,0,.18,owner)
        elif level==2:
            hall(-.18,.13,.18,.64,.53,.39,accent,1)
            stall(.42,-.15,.18,ochre)
        elif level==3:
            hall(-.28,.13,.18,.59,.65,.47,accent,1)
            hall(.35,.16,.18,.45,.62,.38,accent,1)
            stall(.12,-.43,.18,ochre)
        elif level==4:
            hall(0,.22,.18,1.05,.43,.45,accent,1)
            for x in [-.53,.53]:hall(x,-.18,.18,.24,.40,.28,accent)
            for x in [-.40,-.20,0,.20,.40]:
                cone('Exchange colonnade',(x,-.16,.39),.025,.020,.39,light,10)
            for x in [-.30,-.10,.10,.30]:arch(x,-.16,.54,.075,.025,.12,stone)
            box('Exchange covered walk',(0,-.16,.64),(.94,.24,.07),ochre)
            for x in [-.30,.30]:box('Exchange cargo desk',(x,-.43,.28),(.30,.14,.16),wood)
        else:
            hall(0,.18,.18,.89,.48,.54,accent,1)
            for x in [-.57,.57]:tower(x,.12,.18,.14,.52,accent)
            cone('Guild lantern base',(0,.18,.88),.15,.15,.06,stone,8)
            for i in range(8):
                a=math.tau*i/8
                cone('Guild lantern column',(.11*math.cos(a),.18+.11*math.sin(a),.97),.016,.016,.15,brass,8)
            cone('Guild lantern roof',(0,.18,1.09),.18,.045,.15,ochre,8)
            for x in [-.42,.42]:stall(x,-.42,.18,ochre)
    elif track=='politics':
        if level==1:
            hall(0,.08,.18,.62,.48,.32,accent,1)
        elif level==2:
            hall(0,.17,.18,.57,.53,.37,accent,1)
            bell_tower(-.43,.15,.18,accent,.57)
            for x in [-.15,.08,.30]:pointed_window(x,-.12,.32,.10,.23)
        elif level==3:
            hall(0,.14,.18,.60,.49,.38,accent,1)
            for x in [-.58,.58]:tower(x,.12,.18,.17,.46,accent)
            box('Fortress curtain',(0,-.33,.31),(1.1,.12,.26),stone)
        elif level==4:
            hall(0,.19,.18,.70,.54,.50,accent,1)
            for x in [-.48,.48]:bell_tower(x,.01,.18,accent,.64)
            cone('Cathedral rose window',(0,-.10,.56),.105,.105,.035,window,16).rotation_euler.x=math.pi/2
            for i in range(8):
                a=math.tau*i/8
                rod('Rose window tracery',(0,-.126,.56),(.09*math.cos(a),-.126,.56+.09*math.sin(a)),.008,light)
        else:
            hall(0,.18,.18,.66,.51,.58,accent,1)
            for x in [-.57,.57]:tower(x,.10,.18,.18,.67,accent)
            dome(0,.18,.95,.18,accent)
        if level>=2:banner(-.62,-.36,.72,owner)
        if level>=4:
            for i in range(3):box('Ceremonial stair',(0,-.40-i*.07,.19-i*.025),(.54,.15,.06),light)
    else:
        if level==1:
            hall(-.10,.06,.18,.58,.46,.31,accent,1)
            bell_tower(-.52,.08,.18,accent,.38)
            box('Abbey cloister bench',(.36,-.30,.23),(.38,.10,.09),stone)
        elif level==2:
            hall(0,.15,.18,.90,.50,.42,accent,1)
        elif level==3:
            aqueduct()
        elif level==4:
            theater_court(accent)
            hall(-.59,.22,.18,.22,.30,.28,accent)
        else:
            hall(-.13,.15,.18,.66,.54,.48,accent,1)
            hall(.45,-.13,.18,.31,.45,.34,accent)
            dome(-.13,.15,.77,.22,accent)
            tower(-.58,.17,.18,.12,.51,accent)
            for angle in [0,math.pi/3]:
                pts=[(-.13+.12*math.cos(i*math.tau/20),.15+.12*math.sin(angle)*math.sin(i*math.tau/20),1.04+.12*math.cos(angle)*math.sin(i*math.tau/20)) for i in range(21)]
                for a,b in zip(pts,pts[1:]):rod('Academy armillary ring',a,b,.008,brass)
    if track=='trade':
        if level>=3:
            for x in [-.42,-.14,.14,.42]:
                box('Arcade pier',(x,-.30,.34),(.055,.09,.30),light)
                arch(x,-.30,.43,.095,.035,.09,stone)
        if level==4:
            for x in [-.50,0,.50]:cone('Exchange finial',(x,.32,.86),.045,.008,.13,brass,8)
        if level==5:
            for x in [-.48,.48]:tower(x,.32,.18,.11,.54,accent)
    elif track=='politics':
        if level==2:
            for x in [-.55,.55]:box('Administrative annex',(x,.15,.32),(.24,.42,.28),stone)
        if level==4:
            for x in [-.48,.48]:cone('Palace turret',(x,.24,.72),.10,.02,.24,accent,12)
        if level==5:
            for x in [-.38,.38]:banner(x,-.48,.76,blue)
    elif track=='science':
        if level in [2,4,5]:
            for x in [-.33,0,.33]:
                box('Reading room window',(x,-.22,.47),(.12,.035,.20),window)
        if level==4:tower(.53,.27,.18,.11,.53,accent)
        if level==5:
            tower(-.60,.25,.18,.12,.62,accent)
            for x in [-.53,.53]:cone('Garden basin',(x,-.48,.22),.12,.12,.07,stone,12)
    # Distinct institutional details make the five levels readable in the card art.
    if track=='trade':
        if level==2:
            box('Guild ledger counter',(-.42,-.44,.30),(.35,.22,.22),wood)
            for i in range(3):box('Trade parcel',(-.54+i*.12,-.44,.44),(.10,.15,.09),canvas)
        if level==3:
            for x in [-.53,-.31]:
                box('Warehouse crate',(x,-.50,.27),(.17,.17,.18),wood)
        if level>=4:
            for x in [-.49,-.25,0,.25,.49]:
                cone('Exchange column',(x,-.34,.41),.043,.034,.43,light,10)
                cone('Column capital',(x,-.34,.63),.056,.056,.045,brass,10)
            box('Exchange entablature',(0,-.34,.67),(1.13,.15,.07),stone)
        if level==5:
            cone('Guild clock face',(0,-.39,.78),.085,.085,.025,brass,16).rotation_euler.x=math.pi/2
            rod('Clock hand',(0,-.413,.78),(.038,-.413,.81),.008,dark)
    elif track=='politics':
        if level==1:
            box('Council portico roof',(0,-.35,.52),(.43,.22,.055),blue)
            for x in [-.17,.17]:rod('Portico pillar',(x,-.42,.18),(x,-.42,.50),.031,light)
        if level==2:
            for x in [-.47,.47]:
                box('Guardhouse base',(x,-.27,.30),(.24,.25,.24),stone)
                gable(x,-.27,.44,.29,.29,.16,blue)
        if level==3:
            for x in [-.59,-.39,-.19,.01,.21,.41,.61]:
                box('Fortress crenel',(x,-.43,.51),(.10,.13,.16),stone)
        if level==4:
            for x in [-.32,-.11,.11,.32]:
                cone('Palace colonnade',(x,-.39,.43),.036,.029,.43,light,10)
            box('Palace balcony',(0,-.39,.66),(.84,.22,.065),brass)
        if level==5:
            for x in [-.46,0,.46]:
                cone('Assembly roof pinnacle',(x,.22,.90),.07,.015,.24,brass,8)
    else:
        if level==1:
            rod('School bell post',(.46,.27,.18),(.46,.27,.87),.025,wood)
            cone('School bell',(.46,.27,.74),.072,.038,.10,brass,12)
        if level==2:
            for x in [-.30,-.10,.10,.30]:
                box('Library bookcase',(x,-.35,.39),(.15,.08,.28),wood)
                for j in range(3):
                    box('Book spine',(x-.045+j*.045,-.40,.40),(.032,.025,.19),[blue,green,tile][j],.003)
        if level==3:
            cone('Reservoir basin',(.59,-.42,.23),.17,.17,.10,stone,16)
            cone('Reservoir water',(.59,-.42,.29),.13,.13,.015,window,16)
        if level==4:
            for x in [-.52,-.26,0,.26,.52]:
                rod('Lecture hall column',(x,-.39,.18),(x,-.39,.55),.035,light)
            box('Lecture hall colonnade',(0,-.39,.57),(1.2,.15,.06),stone)
        if level==5:
            rod('Armillary stand',(.52,-.43,.18),(.52,-.43,.45),.025,brass)
            cone('Armillary globe',(.52,-.43,.52),.095,.095,.15,green,12)
    if level>1:banner(.63,-.42,.58,owner)
def metropolis(track):
    accent={'trade':tile,'politics':blue,'science':green}[track]
    # Compact vertical landmark fits inside the existing city footprint.
    box('Landmark plinth',(0,0,.04),(.70,.62,.08),stone)
    if track=='trade':
        hall(-.05,.11,.08,.51,.32,.39,accent,1)
        for x in [-.27,.27]:
            hall(x,-.13,.08,.16,.26,.25,accent)
        # A continuous arcaded trading gallery faces the commercial court.
        for x in [-.20,-.065,.07,.205]:
            cone('Exchange column base',(x,-.23,.16),.034,.029,.07,stone,10)
            cone('Exchange column',(x,-.23,.28),.025,.020,.20,light,10)
            cone('Exchange capital',(x,-.23,.385),.032,.034,.045,brass,10)
        for x in [-.1325,.0025,.1375]:arch(x,-.23,.39,.046,.016,.10,stone)
        box('Exchange gallery cornice',(0,-.22,.465),(.51,.18,.05),light)
        # Open timber lantern and hipped market roof distinguish the guild hall
        # from the domed scientific landmarks.
        cone('Market lantern footing',(-.08,.10,.75),.12,.12,.045,stone,8)
        for i in range(8):
            a=math.tau*i/8
            cone('Lantern post',(-.08+.085*math.cos(a),.10+.085*math.sin(a),.82),.012,.012,.12,trim,7)
        cone('Hipped guild roof',(-.08,.10,.92),.145,.045,.13,ochre,8)
        cone('Guild roof finial',(-.08,.10,1.00),.025,.006,.05,brass,8)
        for x in [-.23,.23]:
            for xx in [x-.075,x+.075]:
                rod('Market awning post',(xx,-.35,.13),(xx,-.35,.34),.012,trim)
            for stripe in range(5):
                xa=x-.085+stripe*.034;xb=xa+.034
                poly('Woven market canopy',[(xa,-.36,.34),(xb,-.36,.34),(xb,-.21,.40),(xa,-.21,.40),
                    (xa,-.36,.31),(xb,-.36,.31)],[(0,1,2,3),(4,5,1,0)],ochre if stripe%2==0 else plaster)
            box('Merchant counter',(x,-.30,.20),(.15,.08,.09),wood)
        for x in [-.22,.22]:
            box('Cargo pallet',(x,-.27,.15),(.14,.11,.08),wood)
    elif track=='politics':
        hall(0,.07,.08,.43,.34,.48,accent,1)
        for x in [-.27,.27]:
            tower(x,.05,.08,.12,.68,accent)
            for i in range(8):
                a=math.tau*i/8
                cone('Tower crown stone',(x+.09*math.cos(a),.05+.09*math.sin(a),.78),.027,.022,.08,light,6)
        for i in range(5):
            box('Council ceremonial stair',(0,-.21-i*.033,.16-i*.021),(.42+i*.035,.12,.045),light,.008)
        for x in [-.17,-.06,.06,.17]:
            cone('Portico column base',(x,-.21,.20),.035,.03,.055,stone,10)
            cone('Ceremonial pillar',(x,-.21,.39),.024,.020,.34,light,10)
            cone('Portico capital',(x,-.21,.56),.032,.034,.05,brass,10)
        box('Council balcony',(0,-.20,.60),(.46,.19,.06),stone)
        poly('Civic pediment',[(-.24,-.30,.63),(.24,-.30,.63),(0,-.30,.78),
            (-.24,-.23,.63),(.24,-.23,.63),(0,-.23,.78)],[(0,1,2),(5,4,3),(0,3,4,1),(1,4,5,2),(2,5,3,0)],light)
        cone('Council seal',(0,-.308,.68),.036,.036,.018,blue,12).rotation_euler.x=math.pi/2
        for x in [-.32,.32]:banner(x,-.18,.62,blue)
    else:
        hall(-.10,.05,.08,.38,.42,.37,accent,1)
        dome(-.10,.05,.57,.21,accent)
        tower(.27,.12,.08,.09,.54,accent)
        # The reading court incorporates a small water channel and planted beds.
        box('Canal stone bed',(.02,-.29,.15),(.55,.085,.05),stone)
        box('Canal water',(.02,-.29,.181),(.50,.045,.018),window,.004)
        for x in [-.27,.26]:
            box('Botanical bed',(x,-.18,.17),(.14,.11,.07),light)
            for dx in [-.04,.03]:cone('Garden planting',(x+dx,-.18,.23),.043,.025,.07,green,9)
        # A sighting telescope projects above the reading tower.
        rod('Telescope support',(.27,.12,.66),(.27,.12,.80),.018,brass)
        rod('Telescope barrel',(.19,.12,.77),(.37,.12,.86),.028,brass)
        cone('Telescope eyepiece',(.37,.12,.86),.036,.036,.028,shadow,10).rotation_euler.y=math.pi/2
        # An open armillary ring gives the observatory a distinct skyline.
        for a in [0,math.pi/3]:
            pts=[(-.10+.13*math.cos(t*math.tau/24),.05+math.sin(a)*.13*math.sin(t*math.tau/24),1.03+math.cos(a)*.13*math.sin(t*math.tau/24)) for t in range(25)]
            for p,q in zip(pts,pts[1:]):rod('Armillary meridian',p,q,.009,brass)
    banner(-.27,-.18,.64,owner)
def wall_segment(length=1.0):
    box('Battered footing',(0,0,.045),(length,.30,.09),dark,.018)
    box('Mortar core',(0,0,.30),(length,.205,.48),warm,.008)
    for row in range(6):
        n=max(2,round(length/.19))
        cuts=[-length/2]+[(-length/2+(i+(.5 if row%2 else 1))*length/n) for i in range(n-1)]+[length/2]
        for left,right in zip(cuts,cuts[1:]):
            x=(left+right)/2
            for side in [-1,1]:
                box('Ashlar block',(x,side*(.104+(5-row)*.002),.12+row*.078),(right-left-.009,.064,.071),rng.choice(ashlar),.009)
    box('Walkway coping',(0,0,.575),(length,.29,.055),light,.009)
    n=max(2,round(length/.19))
    for i in range(n):
        x=-length/2+(i+.5)*length/n
        for y in [-.11,.11]:
            box('Merlon',(x,y,.65),(.09,.072,.12),stone,.009)
            box('Merlon cap',(x,y,.715),(.10,.082,.025),light,.005)
def wall_ring():
    r=.61
    for i in range(6):
        a=math.tau*i/6;b=math.tau*(i+1)/6
        x,y=r*math.cos(a),r*math.sin(a)
        xx,yy=r*math.cos(b),r*math.sin(b)
        before=set(bpy.data.objects)
        from mathutils import Matrix
        tr=Matrix.Translation(((x+xx)/2,(y+yy)/2,0))@Matrix.Rotation(math.atan2(yy-y,xx-x),4,'Z')
        if i==4:
            # Open the seaward approach with a compact gate between the towers.
            gate()
            tr=tr@Matrix.Diagonal((.46,1,.85,1))
        else:wall_segment(math.hypot(xx-x,yy-y)-.035)
        for o in set(bpy.data.objects)-before:o.matrix_world=tr@o.matrix_basis
        cone('Corner foundation',(x,y,.055),.19,.18,.11,dark,8)
        cone('Corner tower',(x,y,.39),.16,.14,.60,stone,8)
        for z in [.17,.51]:cone('Tower stringcourse',(x,y,z),.166,.166,.032,light,8)
        cone('Tower coping',(x,y,.70),.19,.19,.065,light,8)
        for j in range(6):
            t=math.tau*j/6
            box('Tower merlon',(x+.14*math.cos(t),y+.14*math.sin(t),.79),(.085,.085,.14),stone,.008)
    for x,y in [(-.52,.28),(-.52,-.28)]:banner(x,y,.73,owner)
def wall_kit():
    wall_segment(1.0)
    # Additional standardized modular pieces occupy a separate source collection.
def gate():
    for x in [-.36,.36]:
        box('Gate footing',(x,0,.05),(.34,.37,.10),dark)
        box('Gate pier',(x,0,.39),(.27,.32,.64),stone)
        box('Gate crown',(x,0,.73),(.31,.37,.07),light)
        for side in [-1,1]:
            for z in [.18,.36,.54]:box('Gate pier quoin',(x,side*.17,z),(.24,.045,.08),rng.choice(ashlar))
    arch(0,0,.48,.24,.10,.30,stone)
    box('Gate lintel',(0,0,.85),(1.02,.36,.10),light)
    for i in range(6):box('Oak gate plank',(-.20+i*.08,0,.29),(.072,.075,.48),wood,.005)
    for z in [.15,.40]:box('Gate strap',(0,-.045,z),(.45,.025,.035),dark,.003)
def make(name,fn):
    start(name);fn()
    attachments={}
    if name in ['wall-straight','wall-short','wall-long']:
        half={'wall-straight':.5,'wall-short':.24,'wall-long':1}[name]
        attachments={'start':(-half,0,0),'end':(half,0,0)}
    if name.startswith('barbarian-') and name in ['barbarian-flagship','barbarian-longship','barbarian-escort']:
        length={'barbarian-flagship':2.5,'barbarian-longship':2.1,'barbarian-escort':1.55}[name]
        attachments={'bow':(length/2,0,.45),'stern':(-length/2,0,.45),'waterline':(0,0,.08),'mass':(0,0,.18)}
    if name in ['handcart','merchant-cart','covered-wagon','cargo-wagon','carriage']:
        attachments={'harness':(-1,0,.23),'axle':(0,0,.22)}
    for label,loc in attachments.items():
        marker=bpy.data.objects.new('ATTACH_'+label,None);common.collection.objects.link(marker)
        marker.empty_display_type='PLAIN_AXES';marker.location=loc;marker['attachment']=label
    return bpy.data.collections[name]
tracks=['trade','politics','science']
for track in tracks:
    for level in range(1,6):make(track+'-'+str(level),lambda t=track,l=level:improvement(t,l))
for track in tracks:make('metropolis-'+track,lambda t=track:metropolis(t))
make('city-walls',wall_ring)
make('wall-straight',wall_kit)
make('wall-gate',gate)
make('wall-short',lambda:wall_segment(.48))
make('wall-long',lambda:wall_segment(2))
def corner_wall(angle):
    from mathutils import Matrix
    wall_segment(.48)
    before=set(bpy.data.objects)
    wall_segment(.48)
    tr=Matrix.Translation((.24+.24*math.cos(angle),.24*math.sin(angle),0))@Matrix.Rotation(angle,4,'Z')
    for o in set(bpy.data.objects)-before:o.matrix_world=tr@o.matrix_basis
make('wall-corner',lambda:corner_wall(math.pi/2))
make('wall-inner-corner',lambda:corner_wall(-math.pi/2))
make('wall-angled',lambda:corner_wall(math.pi/3))
make('wall-curved',lambda:corner_wall(math.pi/6))
def wall_end():
    wall_segment(.24)
    cone('End pier',(.12,0,.28),.14,.12,.50,stone,8)
    cone('Pier cap',(.12,0,.54),.15,.15,.05,light,8)
make('wall-endcap',wall_end)
def stairs():
    for i in range(6):
        box('Stone stair',(-.34+i*.13,0,.04+i*.035),(.15,.32,.08+i*.07),stone,.01)
make('wall-stairs',stairs)
def tower_piece():
    cone('Tower foundation',(0,0,.06),.24,.22,.12,dark,8)
    cone('Tower masonry',(0,0,.32),.20,.17,.45,stone,8)
    cone('Tower parapet',(0,0,.55),.22,.22,.06,light,8)
    for i in range(8):
        a=math.tau*i/8
        box('Tower merlon',(.17*math.cos(a),.17*math.sin(a),.62),(.08,.08,.10),stone)
make('wall-tower',tower_piece)
make('wall-foundation',lambda:box('Stone foundation',(0,0,.07),(1,.24,.14),dark))
make('wall-walkway',lambda:box('Walkway',(0,0,.04),(1,.19,.08),light))
make('wall-parapet',lambda:box('Parapet',(0,0,.11),(1,.07,.22),stone))
make('wall-battlements',lambda:wall_segment(.8))

# Additional reusable, original civilian and maritime presentation assets.
def orb(name,loc,r,mat,scale=(1,1,1)):
    o=cone(name,loc,r*.72,r*.72,r*1.4,mat,12)
    # A shared low-poly UV sphere provides rounded silhouettes.
    key=('sphere',mat.name)
    if key not in mesh_cache:
        bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=12,v_segments=8,radius=1)
        me=bpy.data.meshes.new(name+' round');bm.to_mesh(me);bm.free();me.materials.append(mat);mesh_cache[key]=me
    bpy.data.objects.remove(o,do_unlink=True)
    o=obj_mesh(name,mesh_cache[key],loc);o.scale=tuple(r*v for v in scale);return o
def wheel(x,y,z,r=.20):
    # Axle is along Y.
    for i in range(12):
        a=math.tau*i/12;b=math.tau*(i+1)/12
        rod('Wheel rim',(x+r*math.cos(a),y,z+r*math.sin(a)),(x+r*math.cos(b),y,z+r*math.sin(b)),.026,wood)
    for i in range(6):
        a=math.tau*i/6
        rod('Wheel spoke',(x,y,z),(x+r*math.cos(a),y,z+r*math.sin(a)),.016,trim)
    rod('Wheel hub',(x,y-.045,z),(x,y+.045,z),.045,brass)
def crate(x,y,z,s=.22):
    box('Cargo chest',(x,y,z+s/2),(s,s,s),wood)
    for a in [-.33,.33]:
        box('Chest binding',(x+a*s,y,z+s/2),(.027,s+.013,s+.013),trim,.004)
def cart(kind):
    box('Cart chassis',(0,0,.26),(1.0,.64,.10),trim)
    box('Cargo floor',(0,0,.34),(.96,.62,.06),wood)
    for x in ([-.31,.31] if kind in ['covered-wagon','cargo-wagon','carriage'] else [0]):
        rod('Axle',(x,-.46,.22),(x,.46,.22),.035,trim)
        for y in [-.43,.43]:
            before=set(bpy.data.objects)
            wheel(x,y,.22)
            for part in set(bpy.data.objects)-before:part['wheel_pivot']=(x,y,.22)
    for y in [-.30,.30]:
        for z in [.42,.52]:box('Side plank',(0,y,z),(.95,.045,.08),wood,.008)
    for y in [-.22,.22]:rod('Draw shaft',(-.42,y,.28),(-1.00,y,.23),.035,trim)
    if kind in ['covered-wagon','carriage']:
        for x in [-.43,-.14,.14,.43]:
            for j in range(8):
                a=math.pi*j/8;b=math.pi*(j+1)/8
                rod('Canvas hoop',(x,.30*math.cos(a),.54+.40*math.sin(a)),(x,.30*math.cos(b),.54+.40*math.sin(b)),.018,wood)
        v=[];f=[]
        for x in [-.46,.46]:
            for j in range(13):
                a=math.pi*j/12;v.append((x,.32*math.cos(a),.55+.42*math.sin(a)))
        for j in range(12):f.append((j,j+1,j+14,j+13))
        poly('Stretched canvas',v,f,canvas)
    else:
        crate(-.22,0,.38);crate(.08,.06,.38);crate(.17,-.13,.38,.15)
def merchant():
    for y in [-.10,.10]:
        rod('Boot leg',(0,y,.06),(0,y,.37),.062,trim)
        box('Boot',(0,y,.06),(.20,.13,.10),wood)
    cone('Travel coat',(0,0,.49),.22,.14,.39,green,12)
    orb('Head',(0,0,.78),.135,plaster)
    cone('Hat brim',(0,0,.89),.23,.23,.035,wood,16)
    cone('Hat crown',(0,0,.96),.15,.11,.12,trim,12)
    for y in [-.19,.19]:
        rod('Sleeve',(0,y,.63),(-.04,y*1.3,.40),.066,green)
    box('Satchel',(.15,-.12,.40),(.15,.18,.19),wood)
    cone('Coin pouch',(.02,-.20,.39),.07,.04,.12,brass,10)
def camp():
    floor(1.65,1.35);stall(-.18,.14,.18,ochre)
    for x,y in [(.5,.2),(.52,-.2),(-.58,-.25)]:crate(x,y,.18)
    for i in range(3):rod('Fabric roll',(-.60+i*.11,.18,.26),(-.60+i*.11,.49,.26),.055,[green,tile,blue][i])
    banner(.58,-.42,.63,owner)
    box('Merchant counter',(.02,-.40,.26),(.40,.16,.13),wood)
    rod('Scale stem',(0,-.4,.32),(0,-.4,.54),.014,brass)
    rod('Scale beam',(-.16,-.4,.50),(.16,-.4,.50),.012,brass)
    for x in [-.14,.14]:cone('Scale pan',(x,-.4,.42),.065,.065,.018,brass,12)
def longship(kind):
    length={'barbarian-flagship':2.5,'barbarian-longship':2.1,'barbarian-escort':1.55}[kind]
    width=length*.20
    # Cross sections form an upswept clinker hull.
    verts=[];faces=[]
    for i in range(13):
        t=i/12;x=(t-.5)*length;w=width*.5*max(.055,math.sin(math.pi*t)**.7)
        up=.08+.37*abs(2*t-1)**4
        for y,z in [(-w,up+.16),(-w*.82,up), (0,up-.08),(w*.82,up),(w,up+.16)]:
            verts.append((x,y,z))
    for i in range(12):
        for j in range(4):faces.append((i*5+j,(i+1)*5+j,(i+1)*5+j+1,i*5+j+1))
    poly('Clinker hull',verts,faces,wood)
    if kind=='barbarian-flagship':
        # Raised carved stems and a stepped command platform distinguish the flagship.
        for side in [-1,1]:
            points=[(side*length*.43,0,.34),(side*length*.50,0,.57),
                    (side*length*.51,0,.76),(side*length*.47,0,.84)]
            for a,b in zip(points,points[1:]):rod('Carved stem timber',a,b,.055,trim)
            orb('Stem finial',(side*length*.47,0,.84),.073,brass)
        box('Raised stern deck',(-length*.33,0,.39),(.36,width*.63,.09),trim)
        orb('Chieftain head',(-length*.33,0,.72),.083,plaster)
        cone('Chieftain mantle',(-length*.33,0,.56),.14,.075,.22,tile,12)
        cone('Chieftain circlet',(-length*.33,0,.79),.08,.075,.036,brass,12)
        banner(-length*.40,0,.46,owner)
        for side in [-1,1]:
            for i in range(10):
                t0=.09+i*.082;t1=t0+.082
                def strake(t):
                    w=width*.5*max(.055,math.sin(math.pi*t)**.7)
                    return ((t-.5)*length,side*w*.91,.14+.37*abs(2*t-1)**4)
                rod('Raised clinker strake',strake(t0),strake(t1),.014,light)
    for side in [-1,1]:
        for i in range(12):
            def edge(k):
                t=k/12;return ((t-.5)*length,side*width*.5*max(.055,math.sin(math.pi*t)**.7),.24+.37*abs(2*t-1)**4)
            rod('Gunwale',edge(i),edge(i+1),.025,trim)
        for i in range(7):
            t=.19+i*.103;x=(t-.5)*length;y=side*width*.5*math.sin(math.pi*t)**.7
            o=cone('Painted round shield',(x,y,.29),.09,.09,.028,blue if i%2 else tile,12)
            o.rotation_euler.x=math.pi/2
    for i in range(7):
        x=(i-3)*length/9;box('Deck bench',(x,0,.23),(.10,width*.77,.055),wood)
    for i in range(5):
        x=(i-2)*length/8
        orb('Crew head',(x,0,.47),.075,plaster)
        cone('Crew coat',(x,0,.34),.085,.060,.16,blue,10)
    for side in [-1,1]:
        for i in range(6):
            x=(i-2.5)*length/8
            # One pivot per paddle, with a shared rhythmic stroke.
            v=[(-.018,0,0),(.018,0,0),(.018,side*.30,0),(-.018,side*.30,0),
               (-.057,side*.28,0),(.057,side*.28,0),(.046,side*.44,0),(-.046,side*.44,0)]
            o=poly('Rowing oar',v,[(0,1,2,3),(4,5,6,7)],wood)
            o.location=(x,side*width*.42,.29)
            for frame in range(1,34):
                o.rotation_euler.z=side*math.sin((frame-1)*math.tau/32)*.20
                o.keyframe_insert(data_path='rotation_euler',frame=frame)
    bpy.context.scene.frame_set(1);bpy.context.scene.frame_end=33
    rod('Mast',(0,0,.20),(0,0,1.55),.036,trim)
    rod('Yard',(-.03,-width*.95,1.29),(-.03,width*.95,1.29),.025,wood)
    v=[];f=[]
    for row in range(5):
        for col in range(9):
            t=col/8;h=row/4
            v.append((.12*math.sin(math.pi*t)*math.sin(math.pi*h), (t-.5)*width*1.85,1.29-h*.75))
    for row in range(4):
        for col in range(8):
            n=row*9+col;f.append((n,n+1,n+10,n+9))
    poly('Curved woven sail',v,f,tile)
    for x in [-length*.46,length*.46]:rod('Standing rigging',(x,0,.53),(0,0,1.5),.012,trim)
    banner(-.01,0,1.55,owner)
def prop(kind):
    floor(.95,.72)
    if kind in ['writing-desk','counting-table','research-table','tailoring-table']:
        box('Table top',(0,0,.49),(.75,.47,.065),wood)
        for x in [-.29,.29]:
            for y in [-.16,.16]:box('Table leg',(x,y,.32),(.055,.055,.30),trim)
        if kind=='counting-table':
            for x,y in [(-.20,0),(0,.07),(.18,-.06)]:
                for z in range(3):cone('Coin stack',(x,y,.55+z*.026),.075,.075,.022,brass,16)
        elif kind=='tailoring-table':
            for x in [-.22,0,.22]:rod('Textile roll',(x,-.16,.57),(x,.16,.57),.066,[green,tile,blue][int((x+.22)/.22)%3])
        else:
            box('Open manuscript',(0,0,.54),(.30,.28,.035),plaster)
            cone('Ink pot',(.24,.08,.56),.06,.045,.10,blue,12)
    elif kind=='bookshelf':
        for x in [-.35,.35]:box('Shelf side',(x,0,.57),(.08,.35,.77),wood)
        for z in [.23,.46,.70,.94]:box('Shelf',(0,0,z),(.75,.35,.055),wood)
        for z in [.26,.49,.73]:
            for i in range(6):box('Bound volume',(-.27+i*.105,0,z+.08),(.085,.24,.16),[tile,green,blue,ochre][i%4],.005)
    elif kind=='loom':
        for x in [-.34,.34]:box('Loom upright',(x,0,.55),(.07,.12,.73),wood)
        for z in [.30,.83]:box('Loom beam',(0,0,z),(.78,.13,.08),trim)
        for i in range(9):rod('Warp thread',(-.27+i*.067,0,.32),(-.27+i*.067,0,.82),.009,plaster)
        box('Woven cloth',(0,-.06,.42),(.56,.045,.22),green)
    elif kind=='merchant-scales':
        cone('Scale base',(0,0,.23),.26,.23,.09,brass)
        rod('Scale pillar',(0,0,.25),(0,0,.80),.035,brass)
        rod('Balance beam',(-.36,0,.74),(.36,0,.74),.024,brass)
        for x in [-.31,.31]:
            rod('Chain',(x,0,.74),(x,0,.43),.012,trim)
            cone('Pan',(x,0,.42),.12,.12,.035,brass)
    elif kind=='telescope':
        cone('Instrument foot',(0,0,.23),.26,.20,.08,stone)
        rod('Instrument stand',(0,0,.24),(0,0,.59),.04,brass)
        rod('Optical tube',(-.30,0,.49),(.28,0,.87),.105,green)
        rod('Lens rim',(.24,0,.84),(.32,0,.89),.13,brass)
for name in ['handcart','merchant-cart','covered-wagon','cargo-wagon','carriage']:
    make(name,lambda n=name:cart(n))
make('merchant-camp',camp)
for name in ['barbarian-flagship','barbarian-longship','barbarian-escort']:
    make(name,lambda n=name:longship(n))
for name in ['writing-desk','counting-table','research-table','tailoring-table','bookshelf','loom','merchant-scales','telescope']:
    make(name,lambda n=name:prop(n))

def supporting_prop(name):
    floor(.95,.72)
    if name in ['manuscripts','parchment-rolls']:
        box('Document chest',(0,0,.34),(.67,.45,.30),wood)
        for i in range(4):
            if name=='manuscripts':
                box('Bound manuscript',(-.20+i*.13,0,.53+i*.025),(.28,.34,.045),[tile,green,blue,ochre][i])
            else:
                rod('Parchment roll',(-.29+i*.19,-.18,.55),(-.29+i*.19,.18,.55),.075,plaster)
    elif name in ['printing-press','coin-press']:
        box('Press bed',(0,0,.26),(.77,.53,.16),dark)
        for x in [-.32,.32]:box('Press upright',(x,0,.60),(.10,.16,.67),wood)
        box('Press crossbeam',(0,0,.91),(.79,.19,.12),trim)
        rod('Press screw',(0,0,.52),(0,0,1.08),.045,brass)
        box('Press plate',(0,0,.50),(.55,.37,.09),stone)
        rod('Press handle',(-.23,0,1.05),(.23,0,1.05),.024,wood)
        if name=='coin-press':
            for x in [-.15,0,.15]:cone('Minted disc',(x,-.16,.37),.065,.065,.022,brass,14)
        else:box('Paper sheet',(0,-.10,.39),(.42,.32,.025),plaster)
    elif name in ['paper-rack','textile-rack']:
        for x in [-.37,.37]:
            box('Rack foot',(x,0,.24),(.16,.50,.10),wood)
            box('Rack post',(x,0,.64),(.065,.085,.77),trim)
        for z in [.45,.70,.96]:box('Rack rail',(0,0,z),(.80,.07,.065),wood)
        for x in [-.23,0,.23]:
            box('Hanging sheet',(x,-.04,.74),(.18,.035,.36),plaster if name=='paper-rack' else [green,tile,blue][int((x+.23)/.23)%3])
    elif name=='spinning-wheel':
        box('Wheel stand',(0,0,.27),(.65,.38,.13),wood)
        box('Wheel upright',(0,0,.52),(.10,.12,.45),trim)
        wheel(0,0,.72,.25)
    elif name=='dye-vats':
        for x in [-.24,.24]:
            cone('Dye vat',(x,0,.40),.18,.21,.36,wood,14)
            cone('Vat rim',(x,0,.58),.22,.22,.045,brass,14)
            cone('Dye',(x,0,.607),.175,.175,.018,blue if x<0 else tile,14)
    elif name in ['coin-chest','lockbox']:
        box('Chest body',(0,0,.38),(.65,.41,.34),wood)
        box('Chest lid',(0,0,.57),(.68,.43,.12),trim,.035)
        for x in [-.22,.22]:box('Brass binding',(x,0,.43),(.045,.45,.40),brass,.006)
        box('Lock',(0,-.23,.43),(.12,.055,.15),brass)
    elif name in ['council-table','throne']:
        if name=='council-table':
            box('Council table',(0,0,.55),(.78,.47,.09),wood)
            for x in [-.28,.28]:
                for y in [-.15,.15]:box('Table leg',(x,y,.35),(.08,.08,.32),trim)
            box('Council map',(0,0,.61),(.37,.26,.025),plaster)
        else:
            box('Seat',(0,0,.42),(.48,.40,.12),wood)
            box('Upholstery',(0,0,.50),(.40,.34,.07),blue)
            box('High back',(0,.18,.69),(.48,.09,.52),trim)
            box('Padded back',(0,.12,.70),(.37,.06,.38),blue)
            for x in [-.24,.24]:box('Arm rest',(x,0,.57),(.07,.40,.08),brass)
    elif name=='globe':
        cone('Globe base',(0,0,.24),.25,.19,.10,brass)
        rod('Globe stand',(0,0,.26),(0,0,.52),.045,trim)
        orb('Terrestrial globe',(0,0,.67),.24,green)
        rod('Globe axis',(-.16,0,.43),(.16,0,.91),.018,brass)
    elif name=='fountain':
        cone('Fountain basin',(0,0,.24),.38,.38,.12,stone,16)
        cone('Basin water',(0,0,.31),.32,.32,.025,window,16)
        cone('Fountain pedestal',(0,0,.47),.13,.08,.32,light,12)
        cone('Upper basin',(0,0,.62),.19,.21,.08,stone,12)
        cone('Upper water',(0,0,.67),.17,.17,.022,window,12)
    elif name=='ceremonial-banner':
        banner(-.15,0,.88,owner)
    elif name=='botanical-planter':
        box('Planter',(0,0,.29),(.65,.46,.20),stone)
        for x in [-.21,0,.21]:
            rod('Plant stem',(x,0,.38),(x,0,.68),.025,green)
            orb('Foliage',(x,0,.66),.14,green)
for name in ['manuscripts','parchment-rolls','printing-press','coin-press','paper-rack','textile-rack',
             'spinning-wheel','dye-vats','coin-chest','lockbox','council-table','throne','globe',
             'fountain','ceremonial-banner','botanical-planter']:
    make(name,lambda n=name:supporting_prop(n))

# Save the editable, unbatched collection library before runtime optimization.
for c in collections.values():
    c.hide_viewport=c.name!='metropolis-trade';c.hide_render=c.name!='metropolis-trade'
scene['asset_family']='Cities and Knights architecture';scene['license']='Original HexLand artwork'
bpy.ops.wm.save_as_mainfile(filepath=str(SRC/'architecture-master.blend'))
selected_exports={name for name in os.environ.get('HEX_CITIES_EXPORT_ONLY','').split(',') if name}
manifest=json.loads((ROOT/'assets/metadata/cities-architecture-exports.json').read_text()) if selected_exports else {}
def export_collection(name,c,low=False):
    destination=OUT/'lod1' if low else OUT
    destination.mkdir(parents=True,exist_ok=True)
    # Batch the export by material. The saved master retains editable components.
    batches={}
    animated=[]
    block_index=0
    for o in list(c.objects):
        if low and o.type=='MESH' and not o.name.startswith('Rowing oar'):
            part=o.name.split('.')[0]
            if part in ['Glazed shingle','Window mullion','Stone course','Dressed course']:continue
            if part=='Ashlar block':
                block_index+=1
                if block_index%3:continue
        if o.type=='EMPTY' or o.name.startswith('Rowing oar'):
            animated.append(o);continue
        if o.type!='MESH' or not o.data.materials:continue
        mat=o.data.materials[0];pivot=tuple(o['wheel_pivot']) if 'wheel_pivot' in o else None
        verts,faces=batches.setdefault((mat.name,pivot),([],[]))
        offset=len(verts);matrix=o.matrix_basis.copy()
        if pivot:
            from mathutils import Matrix
            matrix=Matrix.Translation(-Vector(pivot))@matrix
        verts.extend(tuple(matrix@v.co) for v in o.data.vertices)
        faces.extend(tuple(offset+i for i in p.vertices) for p in o.data.polygons)
    exportcol=bpy.data.collections.new('Export '+name);scene.collection.children.link(exportcol)
    wheel_roots={}
    for (matname,pivot),(verts,faces) in batches.items():
        me=bpy.data.meshes.new(matname);me.from_pydata(verts,[],faces);me.update()
        me.materials.append(bpy.data.materials[matname])
        uv=me.uv_layers.new(name='Surface')
        for face in me.polygons:
            axis=max(range(3),key=lambda i:abs(face.normal[i]));axes=[i for i in range(3) if i!=axis]
            for li in face.loop_indices:
                co=me.vertices[me.loops[li].vertex_index].co
                uv.data[li].uv=(co[axes[0]]*1.7,co[axes[1]]*1.7)
        ob=bpy.data.objects.new(name+' '+matname,me);exportcol.objects.link(ob)
        if pivot:
            if pivot not in wheel_roots:
                root=bpy.data.objects.new('WheelPivot',None);exportcol.objects.link(root)
                root.location=pivot;wheel_roots[pivot]=root
            ob.parent=wheel_roots[pivot]
    copies=[]
    for o in animated:
        copy=o.copy();exportcol.objects.link(copy);copies.append(copy)
    bpy.ops.object.select_all(action='DESELECT')
    for o in exportcol.objects:o.select_set(True)
    opts={'export_animations':True,'export_animation_mode':'SCENE'} if animated else {'export_animations':False}
    bpy.ops.export_scene.gltf(filepath=str(destination/(name+'.glb')),export_format='GLB',use_selection=True,export_extras=True,**opts)
    for o in copies:bpy.data.objects.remove(o,do_unlink=True)
    for o in list(exportcol.objects):
        me=o.data;bpy.data.objects.remove(o,do_unlink=True)
        if me and isinstance(me,bpy.types.Mesh):bpy.data.meshes.remove(me)
    bpy.data.collections.remove(exportcol)

for name,c in collections.items():
    if selected_exports and name not in selected_exports:continue
    export_collection(name,c)
    manifest[name]={'runtime':str((OUT/(name+'.glb')).relative_to(ROOT)),'source':str((SRC/'architecture-master.blend').relative_to(ROOT)),'collection':name}
    if name=='city-walls' or name.startswith(('metropolis-','trade-','politics-','science-','wall-','barbarian-')) or name in ['merchant-camp','handcart','merchant-cart','covered-wagon','cargo-wagon','carriage']:
        export_collection(name,c,True)
        manifest[name]['lod1']=str((OUT/'lod1'/(name+'.glb')).relative_to(ROOT))
(ROOT/'assets/metadata/cities-architecture-exports.json').write_text(json.dumps(manifest,indent=2)+'\n')
