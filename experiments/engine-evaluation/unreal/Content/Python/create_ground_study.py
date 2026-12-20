"""Create an opt-in world-space terrain material. Run as an Unreal Python commandlet."""
from pathlib import Path
import unreal

lib = unreal.MaterialEditingLibrary
folder = '/Game/HexLand/GroundStudy'
unreal.EditorAssetLibrary.make_directory(folder)
source = Path(unreal.Paths.project_dir()).resolve() / 'migration/textures/ground-study.png'
task = unreal.AssetImportTask()
task.set_editor_property('filename', str(source))
task.set_editor_property('destination_path', folder)
task.set_editor_property('destination_name', 'T_ground_study')
task.set_editor_property('automated', True)
task.set_editor_property('replace_existing', True)
unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
texture = unreal.load_asset(folder + '/T_ground_study')
texture.set_editor_property('srgb', False)
texture.set_editor_property('compression_settings', unreal.TextureCompressionSettings.TC_MASKS)
unreal.EditorAssetLibrary.save_loaded_asset(texture)
path = folder + '/M_ground_study'
mat = unreal.load_asset(path) if unreal.EditorAssetLibrary.does_asset_exist(path) else None
if mat:
    lib.delete_all_material_expressions(mat)
else:
    mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
        'M_ground_study', folder, unreal.Material, unreal.MaterialFactoryNew())

def node(cls, x, y):
    return lib.create_material_expression(mat, cls, x, y)
def connect(a, b, pin, output=''):
    lib.connect_material_expressions(a, output, b, pin)
def multiply(a, value, x, y, output=''):
    n = node(unreal.MaterialExpressionMultiply, x, y)
    connect(a, n, 'A', output)
    n.set_editor_property('const_b', value)
    return n
position = node(unreal.MaterialExpressionWorldPosition, -1850, 0)
xy_position = node(unreal.MaterialExpressionComponentMask, -1660, 0)
xy_position.set_editor_property('r', True)
xy_position.set_editor_property('g', True)
connect(position, xy_position, '')
def sample(scale, y):
    uv = multiply(xy_position, scale, -1400, y)
    tex = node(unreal.MaterialExpressionTextureSample, -1150, y)
    tex.set_editor_property('texture', texture)
    tex.set_editor_property('sampler_type', unreal.MaterialSamplerType.SAMPLERTYPE_MASKS)
    connect(uv, tex, 'UVs')
    return tex
broad = sample(1 / 12000, 350)
detail = sample(1 / 950, -200)
def remap(tex, channel, low, high, x, y):
    n = node(unreal.MaterialExpressionLinearInterpolate, x, y)
    a = node(unreal.MaterialExpressionConstant, x-220, y+120)
    a.set_editor_property('r', low)
    b = node(unreal.MaterialExpressionConstant, x-220, y+230)
    b.set_editor_property('r', high)
    connect(a, n, 'A')
    connect(b, n, 'B')
    connect(tex, n, 'Alpha', channel)
    return n
macro = remap(broad, 'R', .78, 1.18, -800, 430)
grain = remap(detail, 'G', .86, 1.12, -800, 40)
variation = node(unreal.MaterialExpressionMultiply, -520, 400)
connect(macro, variation, 'A')
connect(grain, variation, 'B')
pigment = node(unreal.MaterialExpressionVertexColor, -520, 650)
base = node(unreal.MaterialExpressionMultiply, -260, 600)
connect(pigment, base, 'A', 'RGB')
connect(variation, base, 'B')
lib.connect_material_property(base, '', unreal.MaterialProperty.MP_BASE_COLOR)
rough = remap(detail, 'G', .77, .94, -260, 120)
lib.connect_material_property(rough, '', unreal.MaterialProperty.MP_ROUGHNESS)
# Reconstruct a subtle tangent-space normal from the packed texture.
xy = node(unreal.MaterialExpressionAppendVector, -900, -350)
connect(detail, xy, 'A', 'B')
connect(detail, xy, 'B', 'A')
center = node(unreal.MaterialExpressionSubtract, -690, -350)
connect(xy, center, 'A')
center.set_editor_property('const_b', .5)
slope = multiply(center, .45, -490, -350)
normal = node(unreal.MaterialExpressionAppendVector, -250, -350)
connect(slope, normal, 'A')
z = node(unreal.MaterialExpressionConstant, -490, -480)
z.set_editor_property('r', 1)
connect(z, normal, 'B')
lib.connect_material_property(normal, '', unreal.MaterialProperty.MP_NORMAL)
lib.recompile_material(mat)
unreal.EditorAssetLibrary.save_loaded_asset(mat)
unreal.log('HexLand ground study saved: ' + path)
