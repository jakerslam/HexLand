"""Create the native woodland material from the original grove vertex pigments."""
import unreal
lib = unreal.MaterialEditingLibrary
folder, name = '/Game/HexLand/GroveStudy', 'M_woodland_parity'
path = folder + '/' + name
mat = unreal.load_asset(path) if unreal.EditorAssetLibrary.does_asset_exist(path) else None
if mat:
    lib.delete_all_material_expressions(mat)
else:
    mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
        name, folder, unreal.Material, unreal.MaterialFactoryNew())
mat.set_editor_property('used_with_instanced_static_meshes', True)
mat.set_editor_property('two_sided', True)
mat.set_editor_property('shading_model', unreal.MaterialShadingModel.MSM_TWO_SIDED_FOLIAGE)
color = lib.create_material_expression(mat, unreal.MaterialExpressionVertexColor, -700, 0)
base = lib.create_material_expression(mat, unreal.MaterialExpressionMultiply, -450, 0)
lib.connect_material_expressions(color, 'RGB', base, 'A')
base.set_editor_property('const_b', .46)
lib.connect_material_property(base, '', unreal.MaterialProperty.MP_BASE_COLOR)
scatter = lib.create_material_expression(mat, unreal.MaterialExpressionMultiply, -200, 150)
lib.connect_material_expressions(base, '', scatter, 'A')
scatter.set_editor_property('const_b', .12)
lib.connect_material_property(scatter, '', unreal.MaterialProperty.MP_SUBSURFACE_COLOR)
rough = lib.create_material_expression(mat, unreal.MaterialExpressionConstant, -200, 300)
rough.set_editor_property('r', .88)
lib.connect_material_property(rough, '', unreal.MaterialProperty.MP_ROUGHNESS)
lib.recompile_material(mat)
unreal.EditorAssetLibrary.save_loaded_asset(mat)
