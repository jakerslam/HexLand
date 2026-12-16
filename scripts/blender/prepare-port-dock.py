"""Adapt Poly Haven's CC0 Modular Wooden Pier for HexLand.
Usage: Blender -b -P scripts/blender/prepare-port-dock.py -- /path/to/pier.gltf /absolute/repo
"""
import bpy, sys, os
from mathutils import Vector, Matrix
source, root = sys.argv[sys.argv.index('--')+1:][:2]
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=source)
keep = next(o for o in bpy.context.scene.objects if o.type=='MESH' and o.name.startswith('modular_wooden_pier_section_02'))
# Bake the source transform before normalizing the deck and waterline.
mesh = keep.data.copy()
mesh.transform(keep.matrix_world)
obj=bpy.data.objects.new('HexLand_Port_Dock',mesh)
bpy.context.collection.objects.link(obj)
for o in list(bpy.context.scene.objects):
 if o!=obj: bpy.data.objects.remove(o,do_unlink=True)
pts=[v.co.copy() for v in mesh.vertices]
lo=Vector(tuple(min(p[i] for p in pts) for i in range(3)))
hi=Vector(tuple(max(p[i] for p in pts) for i in range(3)))
length=hi.y-lo.y
for v in mesh.vertices:
 v.co.x=(v.co.x-(lo.x+hi.x)/2)/length
 v.co.y=(v.co.y-(lo.y+hi.y)/2)/length
 v.co.z=(v.co.z-1.8)/length
# Replace photographic materials with a compact, warm painted palette.
for i,mat in enumerate(list(mesh.materials)):
 name=mat.name.lower() if mat else ''
 color=(.48,.25,.095,1) if 'plank' in name else (.25,.115,.045,1)
 m=bpy.data.materials.new('Dock | '+('Honey oak' if 'plank' in name else 'Dark timber'))
 m.diffuse_color=color
 m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=color
 bs.inputs['Roughness'].default_value=.92
 mesh.materials[i]=m
bpy.context.view_layer.objects.active=obj
obj.select_set(True)
dec=obj.modifiers.new('Game mesh simplification','DECIMATE');dec.ratio=.24
bpy.ops.object.modifier_apply(modifier=dec.name)
obj.data.update()
for p in obj.data.polygons:p.use_smooth=False
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(root,'assets/blender/hexland-port-dock.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(root,'apps/web/public/assets/docks/hexland-port-dock.glb'),export_format='GLB',use_selection=True)
