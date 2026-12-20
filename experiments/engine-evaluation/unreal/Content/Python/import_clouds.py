"""Import generated cloud sprites and their translucent, unlit material."""
from pathlib import Path
import unreal

root = Path(unreal.Paths.project_dir()).resolve()
dest = '/Game/HexLand/Atmosphere'
textures = []
for seed in (13, 47, 89):
    task = unreal.AssetImportTask()
    task.filename = str(root / 'generated-fbx/clouds' / f'cloud_{seed}.png')
    task.destination_path = dest
    task.destination_name = f'T_cloud_{seed}'
    task.automated = True
    task.save = True
    task.replace_existing = True
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    textures.append(unreal.load_asset(f'{dest}/T_cloud_{seed}'))
lib = unreal.MaterialEditingLibrary
for seed, texture in zip((13, 47, 89), textures):
    name = f'M_cloud_{seed}'
    mat = unreal.load_asset(f'{dest}/{name}') if unreal.EditorAssetLibrary.does_asset_exist(f'{dest}/{name}') else None
    if mat is None:
        mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset(name, dest, unreal.Material, unreal.MaterialFactoryNew())
    lib.delete_all_material_expressions(mat)
    mat.set_editor_property('blend_mode', unreal.BlendMode.BLEND_TRANSLUCENT)
    mat.set_editor_property('shading_model', unreal.MaterialShadingModel.MSM_UNLIT)
    mat.set_editor_property('two_sided', True)
    sample = lib.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -500, 0)
    sample.set_editor_property('texture', texture)
    opacity = lib.create_material_expression(mat, unreal.MaterialExpressionMultiply, -200, 180)
    strength = lib.create_material_expression(mat, unreal.MaterialExpressionConstant, -450, 300)
    strength.set_editor_property('r', .48)
    lib.connect_material_expressions(sample, 'A', opacity, 'A')
    lib.connect_material_expressions(strength, '', opacity, 'B')
    lib.connect_material_property(sample, 'RGB', unreal.MaterialProperty.MP_EMISSIVE_COLOR)
    lib.connect_material_property(opacity, '', unreal.MaterialProperty.MP_OPACITY)
    lib.recompile_material(mat)
    unreal.EditorAssetLibrary.save_loaded_asset(mat)
