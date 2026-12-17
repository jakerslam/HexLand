"""Build the remaining original HexLand monuments and their staged GLB exports."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from monumental_common import *
LOD=False

def terrace(long=False):
    if long:
        box('Valley footing',(0,0,.06),(2.20,.94,.12),dark,.035)
        box('Dressed terrace',(0,0,.15),(2.12,.88,.09),stone,.025)
    else:
        cone('Basalt foundation',(0,0,.06),1.10,1.08,.12,dark,12)
        cone('Terrace',(0,0,.15),1.04,1.00,.10,stone,12)
    for i in range(4):
        box('Entrance step',(0,(-.43 if long else -.96)-i*.055,.17-i*.035),(.42,.13,.07),light,.01)

def arch(x,y,z,r,thick,depth,mat):
    # Voussoirs form an open arch in the X/Z plane.
    for i in range(9):
        a=math.pi*i/9+.009;b=math.pi*(i+1)/9-.009
        v=[]
        for yy in [y-depth/2,y+depth/2]:
            for rr,aa in [(r,a),(r+thick,a),(r+thick,b),(r,b)]:
                v.append((x+rr*math.cos(aa),yy,z+rr*math.sin(aa)))
        poly('Radial arch stone',v,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],light if i==4 else mat)

def pennant(name,x,y,z):
    rod('Flagstaff',(x,y,.22),(x,y,z),.018,trim)
    p=pivot(name,(x,y,z));bpy.context.view_layer.update()
    o=poly('Heraldic banner',[(x,y,z),(x+.29,y,z-.04),(x+.20,y,z-.13),(x,y,z-.16)],[(0,1,2,3)],herald);parent(o,p)

def masonry_box(name,x,y,z,w,d,h,mat=stone):
    box(name,(x,y,z+h/2),(w,d,h),mat)
    if LOD:return
    # Staggered dressed courses on the visible faces.
    for row in range(1,max(2,round(h/.13))):
        zz=z+row*h/max(2,round(h/.13))
        box('Masonry string',(x,y-d/2-.004,zz),(w,.012,.012),warm,.002)
        for col in range(3):
            xx=x-w/2+(col+.5+(row%2)*.35)*w/3
            if xx<x+w/2:box('Stone joint',(xx,y-d/2-.009,zz+.055),(.009,.013,.09),warm,.002)

def battlements(x,y,z,w,d):
    for i in range(5):
        xx=x-w/2+(i+.5)*w/5
        for yy in [y-d/2,y+d/2]:box('Merlon',(xx,yy,z),(.11,.12,.15),light,.01)
    for i in range(1,4):
        yy=y-d/2+i*d/4
        for xx in [x-w/2,x+w/2]:box('Merlon',(xx,yy,z),(.12,.11,.15),light,.01)

def citadel(stage,lod):
    terrace()
    if stage==1:
        scaffold(0,0,.72)
        for x in [-.65,.65]:
            for y in [-.55,.55]:cone('Tower footing',(x,y,.26),.20,.18,.13,stone,10)
        return
    # Open gate and enclosing curtain walls.
    for x in [-.65,.65]:
        box('Curtain wall',(x,0,.44),(.15,1.10,.48),stone)
        box('Wall coping',(x,0,.70),(.19,1.12,.05),light)
    box('Rear curtain',(0,.56,.44),(1.35,.15,.48),stone)
    for x in [-.45,.45]:box('Gate wall',(x,-.56,.42),(.42,.15,.44),stone)
    arch(0,-.56,.39,.18,.10,.17,light)
    for x in [-.65,.65]:
        for y in [-.55,.55]:
            cone('Round tower',(x,y,.56),.23,.19,.74,stone,10)
            cone('Tower corbel',(x,y,.92),.19,.24,.10,light,10)
            if not lod:
                for zz in [.39,.59,.78]:
                    ring('Tower string course',x,y,zz,.23-(zz-.2)*.045,.025,.025,warm,10)
                box('Tower arrow slit surround',(x,y-.21,.65),(.085,.04,.17),light,.006)
                box('Tower arrow slit',(x,y-.234,.65),(.035,.015,.12),trim,.002)
            if stage>=3:
                cone('Tower parapet',(x,y,1.01),.23,.23,.13,stone,10)
                if not lod:
                    for i in range(8):
                        a=math.tau*i/8
                        box('Tower merlon',(x+.20*math.cos(a),y+.20*math.sin(a),1.11),(.09,.09,.12),light,.008)
    masonry_box('Central keep',0,.14,.22,.68,.61,.80 if stage>=3 else .48)
    if stage>=3:
        box('Keep cornice',(0,.14,1.02),(.75,.68,.08),light)
        battlements(0,.14,1.11,.70,.63)
        for x in [-.18,.18]:
            box('Keep window',(x,-.173,.78),(.10,.025,.19),window)
        if stage==3:scaffold(0,.14,1.30)
    if stage==4:
        roof(0,.14,1.07,.30,.27,.24)
        cottage(.31,-.20,.22,.32,.30)
        pennant('Citadel_BannerPivot',-.65,.55,1.48)
        if not lod:
            for x in [-.42,.42]:
                box('Gate timber',(x,-.645,.39),(.18,.04,.29),trim)
            for x in [-.58,.58]:cone('Courtyard lamp',(x,-.43,.39),.035,.035,.28,bronze,6)

def dome(x,y,z,r):
    verts=[];faces=[];rings=7;n=20
    for j in range(rings+1):
        a=math.pi/2*j/rings
        for i in range(n):
            t=math.tau*i/n;verts.append((x+r*math.cos(a)*math.cos(t),y+r*math.cos(a)*math.sin(t),z+r*.92*math.sin(a)))
    for j in range(rings):
        for i in range(n):
            k=j*n+i;faces.append((k,j*n+(i+1)%n,(j+1)*n+(i+1)%n,k+n))
    poly('Copper hemispherical dome',verts,faces,copper)
    for i in range(0,n,2):
        t=math.tau*i/n
        for j in range(rings):
            a=math.pi/2*j/rings;b=math.pi/2*(j+1)/rings
            rod('Dome rib',(x+r*math.cos(a)*math.cos(t),y+r*math.cos(a)*math.sin(t),z+r*.92*math.sin(a)),
                (x+r*math.cos(b)*math.cos(t),y+r*math.cos(b)*math.sin(t),z+r*.92*math.sin(b)),.012,bronze)

def observatory(stage,lod):
    terrace()
    if stage==1:
        cone('Rotunda footing',(-.23,.15,.26),.52,.52,.12,light,16);scaffold(-.23,.15,.67);return
    x,y=-.23,.15
    cone('Rotunda plinth',(x,y,.28),.53,.51,.12,light,16)
    cone('Rotunda walls',(x,y,.55),.47,.47,.47 if stage>=3 else .30,stone,16)
    if stage>=3:
        ring('Drum cornice',x,y,.79,.50,.07,.07,light,20)
        for i in range(8):
            a=math.tau*i/8;xx=x+.47*math.cos(a);yy=y+.47*math.sin(a)
            cone('Colonnade',(xx,yy,.55),.042,.042,.37,light,8)
        if stage==3:scaffold(x,y,1.23)
    if stage==4:
        dome(x,y,.81,.46)
        cottage(.48,-.24,.22,.52,.50)
        if not lod:cottage(.45,.43,.22,.44,.38)
        p=pivot('Observatory_Rotor',(x,y,1.22));bpy.context.view_layer.update()
        for o in [rod('Telescope barrel',(x,y,1.22),(x+.36,y,1.47),.065,bronze),
                  cone('Optical cap',(x+.36,y,1.47),.085,.085,.05,window,12)]:
            parent(o,p)
        cone('Dome finial',(x,y,1.27),.065,.015,.15,bronze,10)
        pennant('Observatory_BannerPivot',.75,.25,1.10)

def shipyard(stage,lod):
    terrace(True)
    # Slipway slopes towards the water, with a keel and exposed ribs.
    for i in range(6 if lod else 12):
        if lod:
            box('Slipway timber',(0,-.42+i*.15,.23),(.58,.12,.07),wood,.008)
            continue
        yy=-.42+i*.075
        box('Slipway timber',(0,yy,.23+max(0,yy)*.06),(.58,.065,.07),wood,.008)
    for x in [-.26,.26]:rod('Slipway rail',(x,-.49,.24),(x,.45,.31),.035,trim)
    if stage==1:
        scaffold(-.68,.13,.70);return
    for x in [-.72,.72]:
        masonry_box('Workshop',x,.10,.22,.48,.60,.38,stone)
        if stage>=3:roof(x,.10,.60,.29,.35,.25)
        box('Workshop door',(x,-.21,.41),(.19,.045,.29),trim)
    # A tapered carvel hull, with curved ribs and longitudinal strakes.
    count=5 if lod else 8 if stage>=3 else 4
    def hull_width(t):return .235*max(.03,math.sin(math.pi*t))**.65
    for i in range(count):
        t=(i+.25)/(count-.5);t=min(.99,t)
        yy=-.43+t*.86;w=hull_width(t)
        for side in [-1,1]:
            a=(0,yy,.31);b=(side*w*.62,yy,.41);c=(side*w,yy,.64+.08*abs(2*t-1))
            rod('Keel rib lower',a,b,.018,wood);rod('Bent frame',b,c,.018,wood)
    rod('Keel',(0,-.47,.31),(0,.47,.31),.035,trim)
    for side in [-1,1]:
        for band in range(2 if lod else 4):
            height=.38+band*.068
            for i in range(8):
                ta=i/8;tb=(i+1)/8
                wa=hull_width(ta)*(.55+band*.15);wb=hull_width(tb)*(.55+band*.15)
                ya=-.43+ta*.86;yb=-.43+tb*.86
                za=height+.07*abs(2*ta-1);zb=height+.07*abs(2*tb-1)
                if stage==4 or (stage==3 and band<2):
                    rod('Hull strake',(side*wa,ya,za),(side*wb,yb,zb),.019,wood if band%2 else trim)
        if stage==4:
            # Broad lower planks leave the framing visible above the waterline.
            for i in range(6):
                ta=i/6;tb=(i+1)/6
                poly('Carvel hull planking',[
                    (side*hull_width(ta)*.55,-.43+ta*.86,.36+.07*abs(2*ta-1)),
                    (side*hull_width(tb)*.55,-.43+tb*.86,.36+.07*abs(2*tb-1)),
                    (side*hull_width(tb)*.90,-.43+tb*.86,.54+.07*abs(2*tb-1)),
                    (side*hull_width(ta)*.90,-.43+ta*.86,.54+.07*abs(2*ta-1))],[(0,1,2,3)],wood)
    rod('Raised stem',(0,-.43,.31),(0,-.48,.72),.035,trim)
    rod('Sternpost',(0,.43,.31),(0,.44,.70),.035,trim)
    if stage>=3:
        cone('Crane pedestal',(-.40,.32,.35),.15,.12,.24,stone,10)
        p=pivot('Shipyard_Rotor',(-.40,.32,.46));bpy.context.view_layer.update()
        parts=[rod('Crane mast',(-.40,.32,.45),(-.40,.32,1.20),.055,trim),
               rod('Crane jib',(-.40,.32,1.15),(.22,-.10,1.32),.045,wood),
               rod('Crane brace',(-.40,.32,.62),(.16,-.07,1.29),.025,wood)]
        for o in parts:parent(o,p)
        if stage==3:scaffold(.72,.10,.95)
    if stage==4:
        rope=rod('Hoist rope',(.22,-.10,1.32),(.22,-.10,.66),.012,trim)
        cargo=box('Suspended timber',(.22,-.10,.62),(.24,.12,.10),wood)
        parent(rope,p);parent(cargo,p)
        for i in range(4):box('Stored timber',(-.70,.43,.25+i*.045),(.40,.12,.04),wood)
        pennant('Shipyard_BannerPivot',.92,.34,1.12)

def aqueduct(stage,lod):
    terrace(True)
    if stage==1:
        for x in [-.87,-.43,0,.43,.87]:
            box('Pier foundation',(x,0,.24),(.22,.49,.12),dark)
        scaffold(0,0,.65);return
    xs=[-.88,-.44,0,.44,.88]
    for x in xs:
        box('Pier footing',(x,0,.27),(.23,.52,.15),dark)
        masonry_box('Stone pier',x,0,.31,.15,.38,.38 if stage>=3 else .23)
        box('Impost block',(x,0,.67 if stage>=3 else .53),(.21,.43,.07),light)
    if stage>=3:
        for x in [-.66,-.22,.22,.66]:arch(x,0,.65,.145,.077,.39,stone)
        box('Aqueduct trough',(0,0,.88),(2.12,.43,.12),stone)
        for y in [-.19,.19]:box('Channel parapet',(0,y,.98),(2.12,.065,.15),light)
        if stage==3:scaffold(.72,0,1.15)
    if stage==4:
        water=material('Monument channel water',(.10,.48,.52),.25,.1)
        box('Flowing channel',(0,0,.96),(2.03,.28,.035),water,.005)
        box('Reservoir base',(-.92,0,.39),(.37,.65,.27),stone)
        box('Reservoir water',(-.92,0,.55),(.32,.56,.05),water)
        flow=pivot('Aqueduct_Flow',(.0,.0,.985));bpy.context.view_layer.update()
        for i in range(5):
            glint=box('Water glint',(-.8+i*.36,(-1 if i%2 else 1)*.055,1.0),(.12,.016,.008),window,.002)
            parent(glint,flow)
        pennant('Aqueduct_BannerPivot',-1.01,.28,1.22)
        if not lod:
            cottage(.67,-.32,.22,.35,.31)
            for x in [-.88,-.44,0,.44,.88]:
                cone('Channel lantern',(x,-.23,1.10),.035,.025,.10,bronze,8)

def make(kind,stage,lod=False):
    global LOD
    LOD=lod
    group(kind+(' distant' if lod else ' stage '+str(stage)))
    {'citadel':citadel,'observatory':observatory,'shipyard':shipyard,'aqueduct':aqueduct}[kind](stage,lod)

def export(kind):
    for stage in range(1,5):make(kind,stage)
    make(kind,4,True)
    names=[f'{kind} stage {i}' for i in range(1,5)]+[kind+' distant']
    for name in names:
        c=bpy.data.collections[name];c.hide_render=name!=kind+' stage 4';c.hide_viewport=name!=kind+' stage 4'
    scene['asset_id']='monument.'+kind;scene['license']='Original HexLand artwork'
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE/(kind+'-master.blend')))
    result={}
    for name,colname in [(f'{kind}-{i}',f'{kind} stage {i}') for i in range(1,5)]+[(kind+'-lod2',kind+' distant')]:
        c=bpy.data.collections[colname];c.hide_viewport=False;c.hide_render=False
        bymat={}
        for o in list(c.objects):
            if o.type=='MESH' and not o.parent and o.data.materials:
                bymat.setdefault(o.data.materials[0].name,[]).append(o)
        for mat,objects in bymat.items():
            if len(objects)<2:continue
            bpy.ops.object.select_all(action='DESELECT')
            for o in objects:o.select_set(True)
            bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join();objects[0].name=colname+' '+mat
        bpy.ops.object.select_all(action='DESELECT')
        for o in c.objects:o.select_set(True)
        bpy.ops.export_scene.gltf(filepath=str(OUT/(name+'.glb')),export_format='GLB',use_selection=True,export_extras=True)
        result[name]={'triangles':sum(len(p.vertices)-2 for o in c.objects if o.type=='MESH' for p in o.data.polygons),
                      'glb':str((OUT/(name+'.glb')).relative_to(ROOT))}
    return result

manifest={}
for kind in ['citadel','observatory','shipyard','aqueduct']:
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    for c in list(bpy.data.collections):
        if c.name!='Collection':bpy.data.collections.remove(c)
    manifest.update(export(kind))
(ROOT/'assets/metadata/monument-exports.json').write_text(json.dumps(manifest,indent=2)+'\n')
