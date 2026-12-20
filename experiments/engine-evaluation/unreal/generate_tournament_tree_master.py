"""Create an editable tree-family source from the licensed KayKit FBX inputs.

This master preserves imported meshes and UVs. Unreal currently imports the
original FBX files directly with the shared palette, so this is an editable
refinement starting point and does not replace the validated runtime meshes.
"""
import bpy
from pathlib import Path
root=Path(__file__).resolve().parent/'tournament'
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
image=bpy.data.images.load(str(root/'KayKit/hexagons_medieval.png'))
image.pack()
material=bpy.data.materials.new('KayKit palette | CC0')
material.use_nodes=True
nodes=material.node_tree.nodes
texture=nodes.new('ShaderNodeTexImage')
texture.image=image
shader=nodes.get('Principled BSDF')
shader.inputs['Roughness'].default_value=.83
material.node_tree.links.new(texture.outputs['Color'],shader.inputs['Base Color'])
for name in ['tree_single_A','tree_single_B','trees_A_medium']:
    collection=bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(collection)
    bpy.ops.import_scene.fbx(filepath=str(root/'KayKit'/(name+'.fbx')))
    objects=list(bpy.context.selected_objects)
    for obj in objects:
        for old in list(obj.users_collection): old.objects.unlink(obj)
        collection.objects.link(obj)
        if obj.type=='MESH':
            for slot in obj.material_slots: slot.material=material
bpy.ops.wm.save_as_mainfile(filepath=str(root/'masters/WoodlandFamily.blend'))
