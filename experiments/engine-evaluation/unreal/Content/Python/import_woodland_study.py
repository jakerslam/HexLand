"""Import the vertex-pigmented woodland study and build its shared material."""
from pathlib import Path
import unreal
root=Path(unreal.Paths.project_dir()).resolve()
folder='/Game/HexLand/WoodlandStudy'
unreal.EditorAssetLibrary.make_directory(folder)
for species in ('oak','pine','birch'):
    task=unreal.AssetImportTask()
    task.set_editor_property('filename',str(root/'generated-fbx/woodland-study'/(species+'.fbx')))
    task.set_editor_property('destination_path',folder)
    task.set_editor_property('destination_name',species+'_study')
    task.set_editor_property('automated',True)
    task.set_editor_property('replace_existing',True)
    task.set_editor_property('save',True)
    options=unreal.FbxImportUI()
    options.set_editor_property('import_as_skeletal',False)
    options.set_editor_property('import_materials',False)
    options.set_editor_property('import_textures',False)
    task.set_editor_property('options',options)
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    meshes=[unreal.load_asset(p) for p in task.imported_object_paths]
    assert any(isinstance(m,unreal.StaticMesh) for m in meshes),species
lib=unreal.MaterialEditingLibrary
path=folder+'/M_woodland_study'
mat=unreal.load_asset(path) if unreal.EditorAssetLibrary.does_asset_exist(path) else None
if mat:
    lib.delete_all_material_expressions(mat)
else:
    mat=unreal.AssetToolsHelpers.get_asset_tools().create_asset(
        'M_woodland_study',folder,unreal.Material,unreal.MaterialFactoryNew())
mat.set_editor_property('used_with_instanced_static_meshes',True)
mat.set_editor_property('two_sided',True)
mat.set_editor_property('shading_model',unreal.MaterialShadingModel.MSM_TWO_SIDED_FOLIAGE)
color=lib.create_material_expression(mat,unreal.MaterialExpressionVertexColor,-500,0)
lib.connect_material_property(color,'RGB',unreal.MaterialProperty.MP_BASE_COLOR)
scatter=lib.create_material_expression(mat,unreal.MaterialExpressionMultiply,-250,140)
lib.connect_material_expressions(color,'RGB',scatter,'A')
scatter.set_editor_property('const_b',.12)
lib.connect_material_property(scatter,'',unreal.MaterialProperty.MP_SUBSURFACE_COLOR)
rough=lib.create_material_expression(mat,unreal.MaterialExpressionConstant,-250,300)
rough.set_editor_property('r',.88)
lib.connect_material_property(rough,'',unreal.MaterialProperty.MP_ROUGHNESS)
lib.recompile_material(mat)
unreal.EditorAssetLibrary.save_loaded_asset(mat)
