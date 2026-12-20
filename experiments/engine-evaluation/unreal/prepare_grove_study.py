"""Export original HexLand woodland with root flares and spatial leaf pigments.
Run using Blender in background. The approved woodland assets remain untouched.
"""
import bpy
import json
import math
from pathlib import Path

root = Path(__file__).resolve().parent
source = root.parent / 'godot/woodland.json'
out = root / 'generated-fbx/grove-study'
out.mkdir(parents=True, exist_ok=True)
for species, tree in json.loads(source.read_text()).items():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    p, c = tree['positions'], tree['colors']
    verts, pigments = [], []
    for i in range(0, len(p), 3):
        x,y,z = p[i],-p[i+1],p[i+2]
        verts.append((x,y,z))
        r,g,b = c[i:i+3]
        # Broad canopy patches preserve shared colors at coincident vertices.
        patch = math.sin(19*x+7*y+4*z)*math.cos(11*y-5*z)
        leaf = max(0., min(1., (g-r)*14))
        shade = 1 + leaf*(.13*patch + .06*(z-.65))
        pigments.append((max(0,min(1,r*shade)),max(0,min(1,g*shade)),max(0,min(1,b*shade))))
    faces = [(i,i+2,i+1) for i in range(0,len(verts),3)]
    # Low polygon buttress roots anchor the trunk in terrain.
    bark = (.19,.105,.048) if species != 'birch' else (.48,.40,.27)
    for j in range(5):
        angle = j*math.tau/5 + .23
        dx,dy = math.cos(angle),math.sin(angle)
        start=len(verts)
        length=.105 if species=='oak' else .075
        points=[(-dy*.024,dx*.024,.018),(dy*.024,-dx*.024,.018),
                (dx*length,dy*length,.004),(dx*.024,dy*.024,.15)]
        verts.extend(points)
        pigments.extend([bark]*4)
        faces.extend([(start,start+2,start+3),(start+2,start+1,start+3),
                      (start+1,start,start+3)])
    mesh=bpy.data.meshes.new(species+'_grove')
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    color=mesh.color_attributes.new(name='HexLandPigment',type='FLOAT_COLOR',domain='CORNER')
    for loop in mesh.loops:
        color.data[loop.index].color=(*pigments[loop.vertex_index],1)
    mesh.color_attributes.active_color=color
    obj=bpy.data.objects.new(species+'_grove',mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(bpy.data.materials.get('HexLandPigment') or bpy.data.materials.new('HexLandPigment'))
    obj.select_set(True)
    bpy.context.view_layer.objects.active=obj
    bpy.ops.export_scene.fbx(filepath=str(out/(species+'.fbx')),use_selection=True,
        add_leaf_bones=False,axis_forward='-Z',axis_up='Y',colors_type='LINEAR',mesh_smooth_type='FACE')
