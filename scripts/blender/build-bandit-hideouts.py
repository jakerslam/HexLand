"""Original HexLand hideout art. Run Blender -b -P scripts/blender/build-bandit-hideouts.py."""
import bpy, math, random
from pathlib import Path
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'apps/web/public/assets/hideouts'
SOURCE=ROOT/'assets/blender/hideouts'
OUT.mkdir(parents=True,exist_ok=True)
SOURCE.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
bpy.context.preferences.filepaths.save_version=0
for c in list(bpy.data.collections):
    if c.name!='Collection': bpy.data.collections.remove(c)

def mat(name,hexcolor,rough=.86,emit=0):
    rgb=[int(hexcolor[i:i+2],16)/255 for i in (0,2,4)]
    rgb=[v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4 for v in rgb]
    m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*rgb,1);p.inputs['Roughness'].default_value=rough
    if emit:
        p.inputs['Emission Color'].default_value=(*rgb,1);p.inputs['Emission Strength'].default_value=emit
    return m
wood=mat('Weathered timber','70503a');edge=mat('Sun bleached timber','a18058')
canvas=mat('Wine canvas','843e43');patch=mat('Faded canvas','bca784')
dark=mat('Charcoal cloth','343336');rope=mat('Hemp cord','a69069')
leather=mat('Leather','805237');iron=mat('Iron straps','515458',.7)
ground=mat('Trampled soil','886647');ash=mat('Fire stones','71665a')
fire=mat('Amber fire','ff963b',.6,2.2);core=mat('Fire heart','ffd57b',.5,2.7)
skin=mat('Warm skin','c3956c')
coll=None
def collection(name):
    global coll
    coll=bpy.data.collections.new(name);scene.collection.children.link(coll)
def move(o):
    for c in list(o.users_collection): c.objects.unlink(o)
    coll.objects.link(o)
def finish(o,name,m):
    o.name=name;move(o)
    if m:o.data.materials.append(m)
    return o
def box(name,loc,scale,m,bevel=.015):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
    o=finish(bpy.context.object,name,m);o.scale=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        mod=o.modifiers.new('Soft hewn edges','BEVEL');mod.width=bevel;mod.segments=2
        bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=mod.name)
    return o
def ball(name,loc,scale,m,sub=1):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1,location=loc)
    o=finish(bpy.context.object,name,m);o.scale=scale;return o
def beam(name,a,b,r,m):
    a,b=Vector(a),Vector(b);v=b-a
    bpy.ops.mesh.primitive_cylinder_add(vertices=7,radius=r,depth=v.length,location=(a+b)/2)
    o=finish(bpy.context.object,name,m);o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return o
def mesh(name,verts,faces,m):
    data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update()
    o=bpy.data.objects.new(name,data);coll.objects.link(o);data.materials.append(m);return o
def parent(name,loc):
    o=bpy.data.objects.new(name,None);coll.objects.link(o);o.location=loc;return o
def bind(o,p):
    bpy.context.view_layer.update()
    o.parent=p;o.matrix_parent_inverse=p.matrix_world.inverted()
def tent(x,y,w,d,h,angle=0,main=False):
    # Faceted cloth has a sagging ridge and lifted, irregular hems.
    before=set(bpy.data.objects)
    for yy in [-d/2,d/2]:
        beam('Ridge post',(0,yy,0),(0,yy,h*1.08),.047,wood)
    for side in [-1,1]:
        verts=[]
        for j in range(5):
            yy=-d/2+d*j/4
            for i in range(4):
                t=i/3
                verts.append((side*w/2*t,yy,h*(1-t)+.10*t-.12*math.sin(math.pi*j/4)*(1-t)+.035*math.sin(j*2+i)))
        faces=[(j*4+i,j*4+i+1,(j+1)*4+i+1,(j+1)*4+i) for j in range(4) for i in range(3)]
        mesh('Wine canvas panel',verts,faces,canvas if main or side==1 else patch)
        for j in [0,2,4]:
            for i in range(3):beam('Sewn seam',verts[j*4+i],verts[j*4+i+1],.009,rope)
        for yy in [-d/2,d/2]:
            beam('Guy rope',(0,yy,h),(side*(w/2+.21),yy*1.1,.02),.012,rope)
    box('Canvas patch',(w*.29,-d*.08,h*.40+.05),(.18,d*.27,.023),patch,.009).rotation_euler.y=.65
    if main:
        yy=-d/2-.008
        for side in [-1,1]:
            mesh('Tied entrance flap',[(0,yy,h*.98),(side*w*.43,yy,h*.20),
              (side*w*.23,yy-.035,h*.16),(side*w*.13,yy-.025,h*.56)],
              [(0,1,2),(0,2,3)],canvas)
            beam('Flap tie',(side*w*.26,yy-.04,h*.24),(side*w*.38,yy-.04,h*.24),.013,rope)
    beam('Ridge rope',(0,-d/2,h),(0,d/2,h),.018,rope)
    from mathutils import Matrix
    transform=Matrix.Translation((x,y,0)) @ Matrix.Rotation(angle,4,'Z')
    for o in set(bpy.data.objects)-before:o.matrix_world=transform @ o.matrix_world

def tower(x,y):
    for dx in [-.26,.26]:
        for dy in [-.23,.23]:
            beam('Crooked support',(x+dx,y+dy,0),(x+dx*.78+.06,y+dy*.8,1.28),.055,wood)
    for side in [-1,1]:
        beam('Cross brace',(x-.24,y+side*.23,.13),(x+.24,y+side*.2,1.12),.03,edge)
        beam('Cross brace',(x+.24,y+side*.23,.13),(x-.18,y+side*.2,1.12),.03,wood)
    for i in range(5):box('Platform plank',(x-.27+i*.135,y,1.25),(.13,.64,.07),edge)
    for dx in [-.28,.28]:
        for dy in [-.27,.27]:beam('Rail post',(x+dx,y+dy,1.26),(x+dx,y+dy,1.56),.025,wood)
        beam('Rail',(x+dx,y-.27,1.53),(x+dx,y+.27,1.53),.025,wood)
    for dx in [-.13,.13]:beam('Ladder rail',(x+dx,y-.55,.04),(x+dx,y-.30,1.28),.024,wood)
    for i in range(7):
        t=i/7;beam('Ladder rung',(x-.13,y-.55+.25*t,.12+1.1*t),(x+.13,y-.55+.25*t,.12+1.1*t),.018,edge)
def crate(x,y):
    box('Supply crate',(x,y,.14),(.28,.27,.28),wood)
    for dx in [-.105,.105]:box('Crate batten',(x+dx,y-.14,.14),(.036,.025,.27),edge)
    box('Crate lid',(x,y,.285),(.29,.28,.035),edge)
def barrel(x,y):
    ball('Barrel staves',(x,y,.17),(.14,.14,.20),wood,2)
    for z in [.075,.25]:
        bpy.ops.mesh.primitive_torus_add(major_radius=.118,minor_radius=.014,major_segments=12,minor_segments=5,location=(x,y,z))
        finish(bpy.context.object,'Barrel hoop',iron)
def character(x,y,idx):
    p=parent('Actor_%d'%idx,(x,y,0))
    parts=[]
    parts.append(ball('Tunic',(x,y,.19),(.086,.07,.13),canvas if idx==0 else patch,2))
    parts.append(ball('Head',(x,y-.014,.35),(.066,.062,.072),skin,2))
    parts.append(ball('Hood',(x,y+.016,.39),(.079,.071,.048),dark,2))
    for s in [-1,1]:
        parts.append(beam('Boot',(x+s*.04,y,.03),(x+s*.04,y,.13),.027,leather))
        parts.append(beam('Sleeve',(x+s*.075,y,.25),(x+s*.095,y-.04,.15),.025,canvas))
    for o in parts:bind(o,p)

variants=['forest','desert','mountain','clay','farmland','pasture','gold']
for v in variants:
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    for c in list(bpy.data.collections):
        if c.name!='Collection': bpy.data.collections.remove(c)
    collection('01 | Camp ground')
    ball('Trampled clearing',(0,0,.006),(1.66,1.49,.035),ground,2)
    ball('Fire pit ash',(.22,-.18,.052),(.31,.29,.035),ash,2)
    collection('02 | Shelters')
    main_specs={
      'forest':(-.56,.40,1.10,1.38,.94,-.20),
      'desert':(-.53,.38,1.22,1.40,.80,.15),
      'mountain':(-.62,.40,1.02,1.32,1.02,-.38),
      'clay':(-.57,.36,1.14,1.34,.91,-.05),
      'farmland':(-.57,.43,1.06,1.35,.89,-.34),
      'pasture':(-.55,.42,1.13,1.39,.92,-.13),
      'gold':(-.58,.41,1.10,1.35,.95,-.28)}
    tent(*main_specs[v],True)
    tent(.75,.66,.72,.88,.63,.52 if v!='desert' else .12)
    tent(-.95,-.64,.65,.75,.53,-.65 if v not in ['mountain','clay'] else -.12)
    collection('03 | Timber work')
    tower(1.03,-.29)
    # Broken perimeter leaves an open entrance.
    for a,b in [((-1.43,.05),(-1.43,.98)),((-1.40,1.02),(-.65,1.31)),((.0,1.35),(.75,1.24))]:
        for i in range(7):
            t=i/6;x=a[0]+(b[0]-a[0])*t;y=a[1]+(b[1]-a[1])*t
            beam('Fence post',(x,y,.01),(x+.014,y,.31+.035*math.sin(i*4)),.038,wood)
        beam('Fence rail',(*a,.18),(*b,.18),.026,edge)
    collection('04 | Supplies')
    crate(.53,-.87);crate(.86,-.89);barrel(1.16,-.88);barrel(.30,.98)
    for x,y in [(-.47,-1.04),(-.14,-1.13)]:
        box('Bedroll',(x,y,.09),(.28,.17,.11),patch,.045)
        box('Bedroll binding',(x,y,.145),(.033,.18,.025),leather)
    box('Rough bench',(.03,-.76,.14),(.48,.15,.07),edge)
    for x in [-.13,.18]:box('Bench leg',(x,-.76,.07),(.055,.11,.14),wood)
    for x,y in [(-1.2,.15),(.03,.89)]:
        ball('Resource sack',(x,y,.15),(.14,.13,.19),patch,2)
        ball('Sack tie',(x,y,.31),(.07,.06,.035),rope)
    collection('05 | Banner')
    beam('Banner pole',(-.1,1.14,.02),(-.1,1.14,1.32),.027,wood)
    p=parent('BannerPivot',(-.1,1.14,1.24))
    flag=mesh('Notched charcoal banner',[(-.1,1.14,1.24),(.38,1.14,1.19),(.30,1.14,1.03),(.38,1.14,.88),(-.1,1.14,.91)],[(0,1,2,4),(2,3,4)],dark);bind(flag,p)
    mark=ball('Wine insignia',(.10,1.125,1.07),(.065,.018,.065),canvas,1);bind(mark,p)
    collection('06 | Fire')
    for i in range(9):
        a=i*math.tau/9
        ball('Fire ring',(.22+.25*math.cos(a),-.18+.25*math.sin(a),.09),(.095,.08,.065),ash)
    for a in [0,1.05,2.1]:
        dx=.18*math.cos(a);dy=.18*math.sin(a)
        beam('Fire log',(.22-dx,-.18-dy,.10),(.22+dx,-.18+dy,.13),.048,wood)
    p=parent('FlamePivot',(.22,-.18,.13))
    for o in [ball('Flame',(.22,-.18,.29),(.13,.12,.22),fire,2),ball('Flame heart',(.22,-.24,.24),(.08,.07,.15),core,2)]:bind(o,p)
    collection('07 | Camp actors')
    character(-.27,-.38,0);character(.58,.12,1);character(-.93,.15,2)
    # Variant ground accents remain inside the same compact footprint.
    collection('08 | Terrain accents')
    rng=random.Random(57+variants.index(v))
    accent={'forest':wood,'desert':edge,'mountain':ash,'clay':leather,'farmland':rope,'pasture':ground,'gold':edge}[v]
    for i in range(9):
        a=rng.random()*math.tau;r=rng.uniform(1.42,1.62)
        ball('Local ground detail',(math.cos(a)*r,math.sin(a)*r*.90,.045),(.09,.065,.045),accent)
    if v=='forest':
        for x,y in [(-1.36,-.47),(.88,1.15)]:
            beam('Fallen log',(x-.22,y,.10),(x+.22,y+.08,.10),.085,wood)
    elif v=='desert':
        for x,y in [(-1.3,-.8),(.95,1.0)]:
            ball('Sandstone footing',(x,y,.05),(.23,.17,.09),edge)
    elif v in ['mountain','clay','gold']:
        for x,y in [(-1.35,.75),(.92,1.02),(-1.32,-.9)]:
            ball('Rock footing',(x,y,.09),(.21,.17,.17),ash if v=='mountain' else edge)
    elif v=='farmland':
        for i in range(6):
            x=-1.35+i*.10
            beam('Trampled stalk',(x,-.15,.02),(x+.06,-.02,.13),.012,rope)
    elif v=='pasture':
        for i in range(8):
            a=i*math.tau/8
            ball('Meadow stones',(1.45*math.cos(a),1.3*math.sin(a),.04),(.07,.05,.035),ash)
    scene['hexland_asset']='bandit-hideout-'+v
    bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE/(v+'-master.blend')))
    # Keep the editable master modular, then batch static export geometry by material.
    static={}
    for obj in list(scene.objects):
        if obj.type=='MESH' and obj.parent is None and obj.data.materials:
            static.setdefault(obj.data.materials[0].name,[]).append(obj)
    for name,objects in static.items():
        if len(objects)<2: continue
        bpy.ops.object.select_all(action='DESELECT')
        for obj in objects: obj.select_set(True)
        bpy.context.view_layer.objects.active=objects[0]
        bpy.ops.object.join()
        objects[0].name='Static | '+name
    bpy.ops.export_scene.gltf(filepath=str(OUT/(v+'.glb')),export_format='GLB',export_yup=True,export_extras=True)
