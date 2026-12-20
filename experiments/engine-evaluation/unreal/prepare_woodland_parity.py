"""Export HexLand woodland with its original authored normals. Run in Blender."""
import bpy
import json
import math
from pathlib import Path

root = Path(__file__).resolve().parent
out = root / 'generated-fbx/woodland-parity'
out.mkdir(parents=True, exist_ok=True)
for detail in ('full', 'distance'):
  for species, tree in json.loads((out / ('source-' + detail + '.json')).read_text()).items():
      bpy.ops.object.select_all(action='SELECT')
      bpy.ops.object.delete(use_global=False)
      p, n, c = tree['positions'], tree['normals'], tree['colors']
      vertices, normals, pigments = [], [], []
      for i in range(0, len(p), 3):
          x, y, z = p[i:i+3]
          vertices.append((x, -y, z))
          normals.append((n[i], -n[i+1], n[i+2]))
          pigments.append(tuple(c[i:i+3]))
      faces = [(i, i+2, i+1) for i in range(0, len(vertices), 3)]
      mesh = bpy.data.meshes.new(species + '_parity')
      mesh.from_pydata(vertices, [], faces)
      mesh.update()
      for polygon in mesh.polygons:
          polygon.use_smooth = True
      mesh.normals_split_custom_set_from_vertices(normals)
      color = mesh.color_attributes.new(name='HexLandPigment', type='FLOAT_COLOR', domain='CORNER')
      for loop in mesh.loops:
          color.data[loop.index].color = (*pigments[loop.vertex_index], 1)
      mesh.color_attributes.active_color = color
      obj = bpy.data.objects.new(species + '_parity', mesh)
      bpy.context.collection.objects.link(obj)
      mesh.materials.append(bpy.data.materials.get('HexLandPigment') or bpy.data.materials.new('HexLandPigment'))
      obj.select_set(True)
      bpy.context.view_layer.objects.active = obj
      bpy.ops.export_scene.fbx(filepath=str(out / (species + '-' + detail + '.fbx')), use_selection=True,
          add_leaf_bones=False, axis_forward='-Z', axis_up='Y',
          colors_type='LINEAR', mesh_smooth_type='OFF')
