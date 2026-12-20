"""Import opt-in grove meshes. Run after prepare_grove_study.py."""
from pathlib import Path
import unreal

root=Path(unreal.Paths.project_dir()).resolve()
folder='/Game/HexLand/GroveStudy'
unreal.EditorAssetLibrary.make_directory(folder)
for species in ('oak','pine','birch'):
    task=unreal.AssetImportTask()
    task.filename=str(root/'generated-fbx/grove-study'/(species+'.fbx'))
    task.destination_path=folder
    task.destination_name=species+'_grove'
    task.automated=True
    task.replace_existing=True
    task.save=True
    options=unreal.FbxImportUI()
    options.import_as_skeletal=False
    options.import_materials=False
    options.import_textures=False
    task.options=options
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    assert any(isinstance(unreal.load_asset(p),unreal.StaticMesh) for p in task.imported_object_paths), species
unreal.log('HexLand grove study imported')
