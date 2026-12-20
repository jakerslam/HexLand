"""Run in the full Unreal Editor with -ExecutePythonScript to import woodland LODs."""
from pathlib import Path
import unreal

root = Path(unreal.Paths.project_dir()).resolve()
folder = '/Game/HexLand/GroveStudy'
source = root / 'generated-fbx/woodland-parity'
subsystem = unreal.get_editor_subsystem(unreal.StaticMeshEditorSubsystem)
assert subsystem is not None, 'Run this script in the full editor'

for species in ('oak', 'pine', 'birch'):
    task = unreal.AssetImportTask()
    task.filename = str(source / (species + '-full.fbx'))
    task.destination_path = folder
    task.destination_name = species + '_parity'
    task.automated = True
    task.replace_existing = True
    task.save = True
    options = unreal.FbxImportUI()
    options.import_as_skeletal = False
    options.import_materials = False
    options.import_textures = False
    options.static_mesh_import_data.set_editor_property(
        'normal_import_method', unreal.FBXNormalImportMethod.FBXNIM_IMPORT_NORMALS)
    task.options = options
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    mesh = next(unreal.load_asset(p) for p in task.imported_object_paths
                if isinstance(unreal.load_asset(p), unreal.StaticMesh))
    lod = subsystem.import_lod(mesh, 1, str(source / (species + '-distance.fbx')))
    assert lod == 1 and subsystem.get_lod_count(mesh) >= 2, (species, lod)
    unreal.EditorAssetLibrary.save_loaded_asset(mesh)
temporary = folder + '/TemporaryLOD'
if unreal.EditorAssetLibrary.does_directory_exist(temporary):
    unreal.EditorAssetLibrary.delete_directory(temporary)
unreal.log('HEX_WOODLAND_PARITY_COMPLETE')
