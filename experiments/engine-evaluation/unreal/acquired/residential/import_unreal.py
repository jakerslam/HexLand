"""Run with Unreal Editor Python after opening HexLandLab."""
import unreal, pathlib
root=pathlib.Path(__file__).resolve().parent
for path in sorted((root/'glb').glob('*.glb')):
 task=unreal.AssetImportTask()
 task.filename=str(path)
 task.destination_path='/Game/HexLand/Acquired/Residential'
 task.destination_name=path.stem
 task.automated=True
 task.replace_existing=True
 task.save=True
 unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
 unreal.log('RESIDENTIAL_IMPORT '+path.name+' '+str(task.imported_object_paths))
