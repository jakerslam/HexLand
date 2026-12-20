"""Build editable variants from HexLand's original vertex painted woodland study."""
import bpy, time
from pathlib import Path
start=time.monotonic()
root=Path(__file__).resolve().parents[1]
out=root/'generated-fbx'/'woodland-variants'
out.mkdir(parents=True,exist_ok=True)
masters=root.parents[2]/'assets'/'blender'/'woodland'
masters.mkdir(parents=True,exist_ok=True)
variants={'Oak_A':('oak',(1,1,1)), 'Oak_B':('oak',(.82,1.08,.89)),
          'Pine_A':('pine',(1,1,1)), 'Pine_B':('pine',(.85,.9,1.12)),
          'Birch_A':('birch',(1,1,1)), 'Birch_B':('birch',(1.12,.85,.92)),
          'Shrub_A':('oak',(.28,.28,.21)), 'Shrub_B':('birch',(.35,.30,.19)),
          'Groundcover_A':('pine',(.10,.12,.07))}
for name,(species,scale) in variants.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(root/'generated-fbx'/'woodland-study'/(species+'.fbx')))
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
    assert meshes
    for obj in meshes:
        obj.name=name
        obj.scale.x*=scale[0]
        obj.scale.y*=scale[1]
        obj.scale.z*=scale[2]
    bpy.ops.object.select_all(action='DESELECT')
    for obj in meshes: obj.select_set(True)
    bpy.context.view_layer.objects.active=meshes[0]
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(masters/(name+'.blend')))
    bpy.ops.export_scene.fbx(filepath=str(out/(name+'.fbx')),use_selection=True,add_leaf_bones=False)
print('WOODLAND_VARIANTS_SECONDS',time.monotonic()-start)
