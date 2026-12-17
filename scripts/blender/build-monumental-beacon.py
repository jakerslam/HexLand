"""Build the Beacon of Tides master and runtime exports."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from monumental_common import *
def base(stage):
    cone('Basalt coastal footing',(0,0,.055),1.10,1.08,.11,dark,12)
    cone('Retaining masonry',(0,0,.14),1.04,1.00,.10,stone,12)
    cone('Paved terrace',(0,0,.205),.98,.98,.04,light,12)
    for i in range(36):
        a=math.tau*i/36
        sector('Quay blocks',0,0,.105,.18,1.05,1.02,a+.008,a+math.tau/36-.008,rng.choice([stone,warm,light]))
    for i in range(4):
        box('Approach stair',(.15,-.91-i*.065,.19-i*.035),(.43,.15,.08),stone)
    if stage>=2:
        for i in range(10):
            a=math.tau*i/10
            if -1.9<a<-1.1:continue
            x=.91*math.cos(a);y=.91*math.sin(a)
            cone('Parapet post',(x,y,.30),.045,.04,.17,stone,6)
def shaft(height):
    x,y=-.28,.18;z=.23
    cone('Tower structural core',(x,y,z+height/2),.36,.24,height,dark,24)
    rows=max(4,round(height/.13))
    for row in range(rows):
        z0=z+height*row/rows+.006;z1=z+height*(row+1)/rows-.006
        r0=.375-.12*row/rows;r1=.375-.12*(row+1)/rows
        for i in range(12):
            a=math.tau*(i+(row%2)*.5)/12
            sector('Dressed tower stone',x,y,z0,z1,r0,r1,a+.012,a+math.tau/12-.012,rng.choices([stone,light,warm],[20,1,1])[0])
    for t in [.04,.48,.95]:
        r=.37-.12*t
        ring('String course',x,y,z+height*t,r+.035,.045,.045,light)
    for t in [.30,.68]:
        zz=z+height*t
        box('Tower window surround',(x,y-(.365-.12*t),zz),(.15,.065,.24),light)
        box('Tower window inset',(x,y-(.365-.12*t)-.037,zz),(.085,.02,.17),window)
    return x,y,z+height
def lantern(x,y,z):
    cone('Gallery corbel',(x,y,z+.02),.24,.39,.15,stone,16)
    cone('Gallery deck',(x,y,z+.11),.40,.40,.07,light,16)
    ring('Gallery rim',x,y,z+.15,.405,.045,.035,bronze)
    for i in range(16):
        a=math.tau*i/16;xx=x+.375*math.cos(a);yy=y+.375*math.sin(a)
        rod('Gallery baluster',(xx,yy,z+.16),(xx,yy,z+.34),.012,bronze)
    ring('Gallery handrail',x,y,z+.34,.39,.023,.022,bronze)
    cone('Lantern sill',(x,y,z+.20),.24,.24,.08,bronze,12)
    cone('Lantern glazing',(x,y,z+.45),.205,.205,.43,glass,12)
    for i in range(8):
        a=math.tau*i/8;xx=x+.21*math.cos(a);yy=y+.21*math.sin(a)
        rod('Lantern frame',(xx,yy,z+.23),(xx,yy,z+.68),.017,bronze)
    p=pivot('Beacon_LanternRotor',(x,y,z+.45))
    bpy.context.view_layer.update()
    for o in [cone('Fresnel lens',(x,y,z+.45),.10,.10,.25,lamp,16),
              box('Lens reflector',(x+.10,y,z+.45),(.035,.16,.21),bronze)]:
        parent(o,p)
    beam=cone('Lantern light sweep',(x-.52,y,z+.45),.17,.025,.85,beamMat,16)
    beam.rotation_euler.y=math.pi/2
    parent(beam,p)
    cone('Lantern eaves',(x,y,z+.69),.26,.26,.055,bronze,16)
    cone('Copper cupola',(x,y,z+.82),.27,.075,.23,copper,16)
    cone('Cupola finial',(x,y,z+.99),.07,.012,.15,bronze,10)
def flag(x,y,z):
    rod('Signal mast',(x,y,.24),(x,y,z),.018,trim)
    p=pivot('Beacon_FlagPivot',(x,y,z))
    bpy.context.view_layer.update()
    pennant=poly('Player pennant',[(x,y,z),(x+.31,y,z-.04),(x+.23,y,z-.12),(x,y,z-.16)],[(0,1,2,3)],herald)
    parent(pennant,p)
def make(stage,lod=False):
    group('Beacon '+('distant' if lod else 'stage '+str(stage)))
    base(stage)
    x,y=-.28,.18
    if stage==1:
        cone('Tower footing',(x,y,.27),.40,.39,.11,stone,16)
        scaffold(x,y,.72)
        for i in range(5):
            box('Dressed stone stock',(.34+(i%2)*.13,-.30+(i//2)*.13,.29),(.12,.12,.12),rng.choice([stone,light,warm]))
        return
    h=.88 if stage==2 else 1.55
    if lod:
        cone('Tower silhouette',(x,y,.23+h/2),.36,.24,h,stone,12)
        for t in [.08,.48,.95]:ring('Course',x,y,.23+h*t,.37-.12*t,.04,.04,light,12)
    else:shaft(h)
    if stage>=3:
        cottage(.48,-.23,.23,.58,.52)
        if not lod:
            box('Store foundation',(.42,.42,.27),(.50,.42,.08),dark)
            box('Store walls',(.42,.42,.44),(.44,.37,.30),stone)
            roof(.42,.42,.60,.27,.23,.18)
        if stage==3:
            cone('Gallery corbel',(x,y,.23+h+.02),.24,.39,.15,stone,16)
            cone('Gallery deck',(x,y,.23+h+.11),.4,.4,.07,light,16)
            scaffold(x,y,.23+h+.30)
        else:
            lantern(x,y,.23+h)
            flag(.72,.33,1.06)
    elif stage==2:
        scaffold(x,y,.23+h)
        box('Workshop foundation',(.45,-.18,.26),(.60,.55,.09),stone)
    if stage==4 and not lod:
        for i in range(7):
            box('Walkway paving',(.03,-.52+i*.095,.239),(.25,.085,.028),stone,.006)
        for x0,y0 in [(-.78,-.30),(-.70,.60)]:
            cone('Mooring bollard',(x0,y0,.32),.045,.045,.16,trim,8)
            cone('Bollard cap',(x0,y0,.40),.065,.065,.035,bronze,8)

for stage in range(1,5):make(stage)
make(4,True)
scene['asset_id']='monument.beacon-of-tides'
scene['coordinates']='Blender Z up; footprint centered at origin; ground Z=0'
scene['license']='Original HexLand artwork'
bpy.context.preferences.filepaths.save_version=0
# Hide other stage collections in the saved master for convenient editing.
for c in bpy.data.collections:
    if c.name.startswith('Beacon '):c.hide_render=c.name!='Beacon stage 4';c.hide_viewport=c.name!='Beacon stage 4'
bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE/'beacon-master.blend'))
manifest={}
for name,colname in [(f'beacon-{i}',f'Beacon stage {i}') for i in range(1,5)]+[('beacon-lod2','Beacon distant')]:
    c=bpy.data.collections[colname];c.hide_viewport=False;c.hide_render=False
    bpy.ops.object.select_all(action='DESELECT')
    # Merge static geometry by material for a small number of draw calls.
    bymat={}
    for o in list(c.objects):
        if o.type=='MESH' and not o.parent and o.data.materials:
            bymat.setdefault(o.data.materials[0].name,[]).append(o)
    for mat,objects in bymat.items():
        if len(objects)<2:continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in objects:o.select_set(True)
        bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join()
        objects[0].name=colname+' '+mat
    bpy.ops.object.select_all(action='DESELECT')
    for o in c.objects:o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(OUT/(name+'.glb')),export_format='GLB',use_selection=True,export_extras=True)
    tris=sum(len(p.vertices)-2 for o in c.objects if o.type=='MESH' for p in o.data.polygons)
    manifest[name]={'triangles':tris,'glb':str((OUT/(name+'.glb')).relative_to(ROOT))}
(ROOT/'assets/metadata/beacon-exports.json').write_text(json.dumps(manifest,indent=2)+'\n')
