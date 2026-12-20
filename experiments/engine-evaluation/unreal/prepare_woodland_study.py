"""Export the existing HexLand woodland meshes with their authored vertex pigments.
Run in Blender in background. Output is separate from the approved native assets.
"""
import bpy
import json
from pathlib import Path

root=Path(__file__).resolve().parent
source=root.parent/'godot/woodland.json'
out=root/'generated-fbx/woodland-study'
out.mkdir(parents=True,exist_ok=True)
for species,tree in json.loads(source.read_text()).items():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    positions,colors=tree['positions'],tree['colors']
    verts=[(positions[i],-positions[i+1],positions[i+2]) for i in range(0,len(positions),3)]
    faces=[(i,i+2,i+1) for i in range(0,len(verts),3)]
    mesh=bpy.data.meshes.new(species+'_study')
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    color=mesh.color_attributes.new(name='HexLandPigment',type='FLOAT_COLOR',domain='CORNER')
    for loop in mesh.loops:
        i=loop.vertex_index*3
        color.data[loop.index].color=(*colors[i:i+3],1)
    mesh.color_attributes.active_color=color
    obj=bpy.data.objects.new(species+'_study',mesh)
    bpy.context.collection.objects.link(obj)
    mat=bpy.data.materials.get('HexLandPigment') or bpy.data.materials.new('HexLandPigment')
    mesh.materials.append(mat)
    obj.select_set(True)
    bpy.context.view_layer.objects.active=obj
    bpy.ops.export_scene.fbx(filepath=str(out/(species+'.fbx')),use_selection=True,
        add_leaf_bones=False,axis_forward='-Z',axis_up='Y',colors_type='LINEAR')
