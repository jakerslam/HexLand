"""Build original staged landmarks for the Wonders of Catan scenario."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from monumental_common import *

def base():
    cone('Basalt plinth',(0,0,.065),1.06,1.03,.13,dark,12)
    cone('Limestone terrace',(0,0,.16),1.00,.96,.08,stone,12)
    for i in range(3):
        box('Approach step',(0,-.88-i*.055,.14-i*.034),(.48,.13,.065),light,.012)

def arch(x,y,z,r,thick,depth,segments=11):
    for i in range(segments):
        a=math.pi*i/segments+.007;b=math.pi*(i+1)/segments-.007
        v=[]
        for yy in [y-depth/2,y+depth/2]:
            for rr,aa in [(r,a),(r+thick,a),(r+thick,b),(r,b)]:
                v.append((x+rr*math.cos(aa),yy,z+rr*math.sin(aa)))
        poly('Radial arch masonry',v,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],light if i==segments//2 else stone)

def wall(stage,lod):
    base()
    h=.14+stage*.13
    box('Curtain foundation',(0,0,.24),(1.78,.46,.16),dark)
    box('Curtain masonry',(0,0,.27+h/2),(1.69,.31,h),stone)
    if not lod:
        for row in range(1,stage+2):
            z=.27+h*row/(stage+2)
            box('Stone course',(0,-.161,z),(1.68,.012,.012),warm,.002)
            for col in range(7):
                x=-.78+col*.24+(row%2)*.09
                box('Staggered joint',(x,-.166,z+.045),(.009,.012,.07),warm,.002)
    for x in [-.75,.75]:
        cone('Tower',(x,0,.27+h*.62),.22,.18,h*1.24,stone,10)
        ring('Tower cornice',x,0,.27+h*1.24,.205,.05,.06,light,10)
        if stage>=3:
            for i in range(8):
                a=math.tau*i/8
                box('Tower merlon',(x+.17*math.cos(a),.17*math.sin(a),.33+h*1.24),(.075,.075,.12),light)
    if stage>=3:
        for i in range(9):
            box('Battlement',(-.58+i*.145,0,.33+h),(.085,.30,.12),light)

def bridge(stage,lod):
    base()
    for x in [-.78,0,.78]:
        box('Bridge pier',(x,0,.30+stage*.035),(.19,.55,.20+stage*.07),stone)
    if stage>=2:
        for x in [-.39,.39]:
            arch(x,0,.29,.29,.095,.47,5 if lod else 11)
        box('Bridge deck',(0,0,.67),(1.79,.55,.10),light)
    if stage>=3:
        for y in [-.25,.25]:
            box('Parapet',(0,y,.78),(1.78,.07,.16),stone)
            for i in range(10):
                box('Coping',(-.80+i*.18,y,.88),(.15,.09,.04),light)
    if stage==4:
        for x in [-.83,.83]:
            cone('Bridge pavilion',(x,0,.91),.15,.13,.35,stone,8)
            cone('Copper cap',(x,0,1.14),.18,.015,.20,copper,8)

def theater(stage,lod):
    base()
    box('Stage foundation',(0,-.45,.25),(1.35,.56,.15),dark)
    box('Timber stage',(0,-.45,.34),(1.28,.52,.08),wood)
    for row in range(0,stage+1,2 if lod else 1):
        r=.32+row*.16
        segments=5 if lod else 9
        for i in range(segments):
            a=.04+math.pi*i/segments;b=.04+math.pi*(i+1)/segments-.012
            sector('Tiered stone seating',0,-.30,.22,.28+row*.075,r+.06,r+.06,a,b,stone if row%2 else light)
    if stage>=3:
        for x in [-.62,.62]:
            cone('Stage column',(x,-.53,.62),.07,.055,.53,light,10)
            cone('Column capital',(x,-.53,.89),.085,.085,.07,bronze,10)
        box('Stage lintel',(0,-.53,.94),(1.42,.19,.12),stone)
    if stage==4:
        box('Pediment',(0,-.53,1.04),(1.35,.23,.09),copper)
        for x in [-.7,.7]:
            box('Curtain',(x,-.45,.62),(.13,.12,.47),herald)

def castle(stage,lod):
    base()
    box('Castle footing',(0,0,.25),(1.43,1.27,.15),dark)
    h=.18+stage*.11
    box('Great hall',(0,0,.32+h/2),(1.06,.92,h),stone)
    if stage>=2:
        if lod:
            z=.32+h
            poly('Roof silhouette',[(-.58,-.50,z),(.58,-.50,z),(.58,.50,z),(-.58,.50,z),(0,-.50,z+.24),(0,.50,z+.24)],[(0,1,4),(1,2,5,4),(2,3,5),(3,0,4,5)],copper)
        else:roof(0,0,.32+h,.58,.50,.24)
    for x in [-.64,.64]:
        for y in [-.52,.52]:
            th=h*(1.0 if y<0 else 1.3)
            cone('Round tower',(x,y,.31+th/2),.18,.15,th,light,10)
            ring('Tower band',x,y,.31+th,.18,.045,.045,bronze,10)
            if stage>=3:
                cone('Spired roof',(x,y,.38+th),.21,.025,.29,copper,10)
    if stage>=3:
        arch(0,-.48,.43,.18,.08,.14)
        box('Entrance door',(0,-.49,.45),(.28,.05,.30),trim)
    if stage==4:
        cone('Central spire',(0,0,.68+h),.19,.015,.42,bronze,8)

def monument(stage,lod):
    base()
    for i in ([0,2] if lod else range(3)):
        cone('Monument stair',(0,0,.23+i*.065),.73-i*.11,.70-i*.11,.075,light,8)
    h=.15+stage*.14
    box('Inscribed pedestal',(0,0,.42+h/2),(.55,.55,h),stone)
    box('Pedestal crown',(0,0,.45+h),(.66,.66,.08),bronze)
    if stage>=2:
        cone('Tapering column',(0,0,.54+h+.18),.18,.13,.36,light,8)
    if stage>=3:
        cone('Obelisk',(0,0,.92+h+.22),.16,.055,.44,stone,4)
    if stage==4:
        cone('Gilded finial',(0,0,1.39+h),.11,.01,.20,bronze,4)

def ownership_banner():
    cone('Banner pole',(.87,-.62,.48),.018,.015,.64,trim,8)
    cone('Banner finial',(.87,-.62,.82),.043,.008,.09,bronze,8)
    box('Ownership pennant',(.73,-.62,.69),(.27,.025,.19),herald,.008)

builders={'greatWall':wall,'greatBridge':bridge,'grandTheater':theater,'grandCastle':castle,'grandMonument':monument}
manifest={}
for kind,build in builders.items():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    for c in list(bpy.data.collections):
        if c.name!='Collection':bpy.data.collections.remove(c)
    for stage in range(1,5):
        group(kind+' stage '+str(stage));build(stage,False);ownership_banner()
    group(kind+' distant');build(4,True);ownership_banner()
    names=[kind+' stage '+str(i) for i in range(1,5)]+[kind+' distant']
    for name in names:
        c=bpy.data.collections[name];c.hide_render=name!=names[3];c.hide_viewport=name!=names[3]
    scene['asset_id']='wonder.'+kind;scene['license']='Original HexLand artwork'
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE/(kind+'-master.blend')))
    for i,name in enumerate(names):
        c=bpy.data.collections[name];c.hide_viewport=False;c.hide_render=False
        bymat={}
        for o in list(c.objects):
            if o.type=='MESH' and not o.parent and o.data.materials:
                bymat.setdefault(o.data.materials[0].name,[]).append(o)
        for mat,objects in bymat.items():
            if len(objects)<2:continue
            bpy.ops.object.select_all(action='DESELECT')
            for o in objects:o.select_set(True)
            bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join()
        bpy.ops.object.select_all(action='DESELECT')
        for o in c.objects:o.select_set(True)
        filename=kind+('-lod2' if i==4 else '-'+str(i+1))+'.glb'
        bpy.ops.export_scene.gltf(filepath=str(OUT/filename),export_format='GLB',use_selection=True)
        manifest[filename]={'source':str((SOURCE/(kind+'-master.blend')).relative_to(ROOT)),
            'runtime':str((OUT/filename).relative_to(ROOT))}
(ROOT/'assets/metadata/wonders-of-catan.json').write_text(json.dumps(manifest,indent=2)+'\n')
