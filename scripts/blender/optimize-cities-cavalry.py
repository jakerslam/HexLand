"""Batch skinned cavalry meshes by material for strategic rendering.
Run after build-cities-knight-tiers.py. Editable masters remain unmodified.
"""
import bpy
from collections import defaultdict
from pathlib import Path
root=Path(__file__).resolve().parents[2]
out=root/'apps/web/public/assets/cities-knights/models'
sources=[('horse-batched',root/'assets/blender/cavalry/hexland-horse.blend')]
sources += [('rider-tier-'+str(i),root/f'assets/blender/cities-knights/rider-tier-{i}.blend') for i in (1,2,3)]
for name,source in sources:
 bpy.ops.wm.open_mainfile(filepath=str(source))
 rig=next(o for o in bpy.data.objects if o.type=='ARMATURE')
 batches=defaultdict(list)
 for o in rig.children:
  if o.type=='MESH' and len(o.data.materials)==1:
   batches[o.data.materials[0].name].append(o)
 for material,objects in batches.items():
  if len(objects)<2:continue
  bpy.ops.object.select_all(action='DESELECT')
  for o in objects:o.select_set(True)
  bpy.context.view_layer.objects.active=objects[0]
  bpy.ops.object.join()
  objects[0].name='Skinned batch | '+material
 bpy.ops.object.select_all(action='DESELECT')
 rig.select_set(True)
 for o in rig.children:o.select_set(True)
 bpy.context.view_layer.objects.active=rig
 bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_skins=True,export_yup=True)
