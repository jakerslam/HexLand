"""Create a two-sided foliage material for the opt-in crop normal study."""
import unreal
lib = unreal.MaterialEditingLibrary
folder, name = '/Game/HexLand/VegetationStudy', 'M_crop_study'
unreal.EditorAssetLibrary.make_directory(folder)
path = folder + '/' + name
mat = unreal.load_asset(path) if unreal.EditorAssetLibrary.does_asset_exist(path) else None
if mat:
    lib.delete_all_material_expressions(mat)
else:
    mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
        name, folder, unreal.Material, unreal.MaterialFactoryNew())
mat.set_editor_property('two_sided', True)
mat.set_editor_property('shading_model', unreal.MaterialShadingModel.MSM_TWO_SIDED_FOLIAGE)
color = lib.create_material_expression(mat, unreal.MaterialExpressionVertexColor, -500, 0)
lib.connect_material_property(color, 'RGB', unreal.MaterialProperty.MP_BASE_COLOR)
scatter = lib.create_material_expression(mat, unreal.MaterialExpressionMultiply, -240, 160)
lib.connect_material_expressions(color, 'RGB', scatter, 'A')
scatter.set_editor_property('const_b', .18)
lib.connect_material_property(scatter, '', unreal.MaterialProperty.MP_SUBSURFACE_COLOR)
rough = lib.create_material_expression(mat, unreal.MaterialExpressionConstant, -500, 250)
rough.set_editor_property('r', .86)
lib.connect_material_property(rough, '', unreal.MaterialProperty.MP_ROUGHNESS)
lib.recompile_material(mat)
unreal.EditorAssetLibrary.save_loaded_asset(mat)
