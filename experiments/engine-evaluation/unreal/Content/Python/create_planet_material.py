"""Unlit vertex pigment for the globe atlas, shaded in its presentation data."""
import unreal
lib=unreal.MaterialEditingLibrary
dest='/Game/Generated/Ground'
path=dest+'/M_planet'
if unreal.EditorAssetLibrary.does_asset_exist(path):
    mat=unreal.load_asset(path)
    lib.delete_all_material_expressions(mat)
else:
    mat=unreal.AssetToolsHelpers.get_asset_tools().create_asset(
        'M_planet',dest,unreal.Material,unreal.MaterialFactoryNew())
mat.set_editor_property('shading_model',unreal.MaterialShadingModel.MSM_UNLIT)
vertex=lib.create_material_expression(mat,unreal.MaterialExpressionVertexColor,-300,0)
lib.connect_material_property(vertex,'RGB',unreal.MaterialProperty.MP_EMISSIVE_COLOR)
lib.recompile_material(mat)
unreal.EditorAssetLibrary.save_loaded_asset(mat)
