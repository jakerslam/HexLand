"""Import Poly Haven glTF studies into isolated Unreal packages.

Run with Unreal Python after enabling Interchange glTF. Existing production
assets are never touched. Check the log for imported mesh and material paths.
"""
from pathlib import Path
import json
import unreal

root = Path(unreal.Paths.project_dir()).resolve() / 'acquired/vegetation'
destination = '/Game/HexLand/AcquiredVegetation'
for name in ('fern_02', 'pine_sapling_small', 'grass_medium_01'):
    source = root / name / (name + '.gltf')
    document = json.loads(source.read_text())
    for entry in document.get('buffers', []) + document.get('images', []):
        uri = entry.get('uri', '')
        if uri and not uri.startswith('data:'):
            assert (source.parent / uri).is_file(), 'Missing dependency: ' + uri
    task = unreal.AssetImportTask()
    task.filename = str(source)
    task.destination_path = destination + '/' + name
    task.automated = True
    task.replace_existing = True
    task.save = True
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    paths = list(task.imported_object_paths)
    meshes = []
    for path in paths:
        asset = unreal.load_asset(path)
        if isinstance(asset, unreal.StaticMesh):
            meshes.append(path)
            unreal.log('Vegetation mesh ' + path + ' materials=' + str(len(asset.get_editor_property('static_materials'))))
    assert meshes, 'No static mesh imported for ' + name + '; check Interchange glTF plugin and import log'
    unreal.log('Vegetation import ' + name + ': ' + str(paths))
