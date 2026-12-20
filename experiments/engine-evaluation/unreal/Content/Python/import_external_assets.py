"""Import acquired source families without altering production assets."""
from pathlib import Path
import unreal

root=Path(unreal.Paths.project_dir()).resolve()
for family in ('vegetation','residential'):
    script=root/'acquired'/family/'import_unreal.py'
    exec(compile(script.read_text(),str(script),'exec'),{'__file__':str(script)})

assets=unreal.EditorAssetLibrary
tools=unreal.AssetToolsHelpers.get_asset_tools()
lib=unreal.MaterialEditingLibrary
folder='/Game/HexLand/AcquiredArchitecture/Castle'
palette_path=folder+'/T_KenneyPalette'
palette=unreal.load_asset(palette_path) if assets.does_asset_exist(palette_path) else None
if not palette:
    task=unreal.AssetImportTask()
    task.filename=str(root/'acquired/architecture/colormap.png')
    task.destination_path=folder
    task.destination_name='T_KenneyPalette'
    task.automated=True
    task.save=True
    tools.import_asset_tasks([task])
    palette=unreal.load_asset(palette_path)
assert isinstance(palette,unreal.Texture2D)
mat_path=folder+'/M_KenneyPalette'
mat=unreal.load_asset(mat_path) if assets.does_asset_exist(mat_path) else None
if not mat:
    mat=tools.create_asset('M_KenneyPalette',folder,unreal.Material,unreal.MaterialFactoryNew())
    sample=lib.create_material_expression(mat,unreal.MaterialExpressionTextureSample,-400,0)
    sample.set_editor_property('texture',palette)
    lib.connect_material_property(sample,'RGB',unreal.MaterialProperty.MP_BASE_COLOR)
    rough=lib.create_material_expression(mat,unreal.MaterialExpressionConstant,-400,200)
    rough.set_editor_property('r',.85)
    lib.connect_material_property(rough,'',unreal.MaterialProperty.MP_ROUGHNESS)
    lib.recompile_material(mat)
    assets.save_loaded_asset(mat)
for path in assets.list_assets(folder,recursive=False,include_folder=False):
    mesh=unreal.load_asset(path)
    if isinstance(mesh,unreal.StaticMesh):
        for i in range(len(mesh.get_editor_property('static_materials'))):
            mesh.set_material(i,mat)
        assets.save_loaded_asset(mesh)
unreal.log('HEX_EXTERNAL_ASSETS_COMPLETE')
