"""Port the web material registry's ground texture influence to native materials."""
from pathlib import Path
import unreal

lib = unreal.MaterialEditingLibrary
folder = '/Game/HexLand/WebGround'
unreal.EditorAssetLibrary.make_directory(folder)
source = Path(unreal.Paths.project_dir()).resolve() / 'migration/textures'
textures = {}
for name in ('grass', 'soil', 'stone'):
    task = unreal.AssetImportTask()
    task.filename = str(source / ('web-' + name + '.png'))
    task.destination_path = folder
    task.destination_name = 'T_' + name
    task.automated = True
    task.replace_existing = True
    task.save = True
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    texture = unreal.load_asset(folder + '/T_' + name)
    texture.set_editor_property('srgb', True)
    unreal.EditorAssetLibrary.save_loaded_asset(texture)
    textures[name] = texture

path = folder + '/M_ground'
material = unreal.load_asset(path) if unreal.EditorAssetLibrary.does_asset_exist(path) else None
if material:
    lib.delete_all_material_expressions(material)
else:
    material = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
        'M_ground', folder, unreal.Material, unreal.MaterialFactoryNew())

def node(cls, x, y):
    return lib.create_material_expression(material, cls, x, y)
def link(a, output, b, pin):
    lib.connect_material_expressions(a, output, b, pin)

uv = node(unreal.MaterialExpressionTextureCoordinate, -1200, 300)
scale = node(unreal.MaterialExpressionScalarParameter, -1200, 500)
scale.set_editor_property('parameter_name', 'TextureScale')
scale.set_editor_property('default_value', 1.0)
scaled = node(unreal.MaterialExpressionMultiply, -950, 300)
link(uv, '', scaled, 'A')
link(scale, '', scaled, 'B')
sample = node(unreal.MaterialExpressionTextureSampleParameter2D, -720, 300)
sample.set_editor_property('parameter_name', 'SurfaceTexture')
sample.set_editor_property('texture', textures['grass'])
link(scaled, '', sample, 'UVs')
influence = node(unreal.MaterialExpressionScalarParameter, -720, 550)
influence.set_editor_property('parameter_name', 'TextureInfluence')
influence.set_editor_property('default_value', .42)
white = node(unreal.MaterialExpressionConstant, -720, 750)
white.set_editor_property('r', 1.0)
mix = node(unreal.MaterialExpressionLinearInterpolate, -420, 400)
link(white, '', mix, 'A')
link(sample, 'RGB', mix, 'B')
link(influence, '', mix, 'Alpha')
vertex = node(unreal.MaterialExpressionVertexColor, -420, 100)
base = node(unreal.MaterialExpressionMultiply, -150, 300)
link(vertex, 'RGB', base, 'A')
link(mix, '', base, 'B')
lib.connect_material_property(base, '', unreal.MaterialProperty.MP_BASE_COLOR)
rough = node(unreal.MaterialExpressionScalarParameter, -150, 550)
rough.set_editor_property('parameter_name', 'Roughness')
rough.set_editor_property('default_value', .96)
lib.connect_material_property(rough, '', unreal.MaterialProperty.MP_ROUGHNESS)
lib.recompile_material(material)
unreal.EditorAssetLibrary.save_loaded_asset(material)

# Values mirror MATERIAL_DEFINITIONS in the web renderer.
profiles = {
    'pasture': ('grass', 1.2, .42, .96),
    'forest': ('soil', 1.15, .34, .99),
    'farmland': ('soil', 1.25, .34, .99),
    'clay': ('soil', 1.08, .42, .98),
    'desert': ('soil', 1.35, .30, .99),
    'mountain': ('stone', .95, .46, .96),
    'goldField': ('soil', 1.1, .40, .91),
}
for biome, (texture, scale, influence, roughness) in profiles.items():
    name = 'MI_' + biome
    path = folder + '/' + name
    instance = unreal.load_asset(path) if unreal.EditorAssetLibrary.does_asset_exist(path) else None
    if not instance:
        instance = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
            name, folder, unreal.MaterialInstanceConstant, unreal.MaterialInstanceConstantFactoryNew())
    lib.set_material_instance_parent(instance, material)
    lib.set_material_instance_texture_parameter_value(instance, 'SurfaceTexture', textures[texture])
    for key, value in [('TextureScale', scale), ('TextureInfluence', influence), ('Roughness', roughness)]:
        lib.set_material_instance_scalar_parameter_value(instance, key, value)
    unreal.EditorAssetLibrary.save_loaded_asset(instance)
unreal.log('HexLand web ground materials saved')
