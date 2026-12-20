from pathlib import Path
import unreal
root=Path(unreal.Paths.project_dir()).resolve()
dest='/Game/HexLand/Woodland'
unreal.EditorAssetLibrary.make_directory(dest)
for name in ('Oak_A','Oak_B','Pine_A','Pine_B','Birch_A','Birch_B','Shrub_A','Shrub_B','Groundcover_A'):
    task=unreal.AssetImportTask()
    task.filename=str(root/'generated-fbx'/'woodland-variants'/(name+'.fbx'))
    task.destination_path=dest
    task.destination_name=name
    task.automated=True
    task.replace_existing=True
    task.save=True
    opts=unreal.FbxImportUI()
    opts.import_as_skeletal=False
    opts.import_materials=False
    opts.import_textures=False
    task.options=opts
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    mesh=unreal.load_asset(dest+'/'+name)
    assert isinstance(mesh,unreal.StaticMesh),name
    mat=unreal.load_asset('/Game/HexLand/WoodlandStudy/M_woodland_study')
    mesh.set_material(0,mat)
    unreal.EditorAssetLibrary.save_loaded_asset(mesh)
