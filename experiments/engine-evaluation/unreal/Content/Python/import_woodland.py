"""Reimport only woodland assets without rebuilding a level."""
from pathlib import Path
import unreal
root=Path(__file__).resolve().parents[3]
dest='/Game/Generated/Woodland'
unreal.EditorAssetLibrary.make_directory(dest)
for species in ('oak','pine','birch'):
    task=unreal.AssetImportTask()
    task.filename=str(root/'generated-fbx/woodland'/(species+'.fbx'))
    task.destination_path=dest
    task.destination_name=species
    task.automated=True
    task.save=True
    task.replace_existing=True
    options=unreal.FbxImportUI()
    options.import_as_skeletal=False
    options.import_materials=False
    options.import_textures=False
    task.options=options
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    assert any(isinstance(unreal.load_asset(p),unreal.StaticMesh) for p in task.imported_object_paths)
