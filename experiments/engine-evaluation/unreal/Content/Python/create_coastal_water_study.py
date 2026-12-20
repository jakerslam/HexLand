"""Generate the opt-in coastal water material. Geometry supplies linear coast tint."""
import unreal

lib = unreal.MaterialEditingLibrary
folder = '/Game/HexLand/WaterStudy'
name = 'M_ocean_coastal'
path = folder + '/' + name
mat = unreal.load_asset(path) if unreal.EditorAssetLibrary.does_asset_exist(path) else None
if not mat:
    mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
        name, folder, unreal.Material, unreal.MaterialFactoryNew())
lib.delete_all_material_expressions(mat)

def node(cls, x, y):
    return lib.create_material_expression(mat, cls, x, y)

def wire(a, b, pin):
    lib.connect_material_expressions(a, '', b, pin)

def scale(a, amount, x, y):
    b = node(unreal.MaterialExpressionMultiply, x, y)
    wire(a, b, 'A')
    b.set_editor_property('const_b', amount)
    return b

def const(value, x, y):
    c = node(unreal.MaterialExpressionConstant, x, y)
    c.set_editor_property('r', value)
    return c

deep = node(unreal.MaterialExpressionConstant3Vector, -800, 700)
deep.set_editor_property('constant', unreal.LinearColor(.0176, .0802, .1384, 1))
tint = node(unreal.MaterialExpressionScalarParameter, -800, 450)
tint.set_editor_property('parameter_name', 'VertexTint')
tint.set_editor_property('default_value', 0)
vertex = node(unreal.MaterialExpressionVertexColor, -800, 900)
blend = node(unreal.MaterialExpressionLinearInterpolate, -420, 700)
wire(deep, blend, 'A')
lib.connect_material_expressions(vertex, 'RGB', blend, 'B')
wire(tint, blend, 'Alpha')
lib.connect_material_property(blend, '', unreal.MaterialProperty.MP_BASE_COLOR)

# Import the original periodic normal field and sample it at two moving scales.
from pathlib import Path
root = Path(unreal.Paths.project_dir()).resolve()
task = unreal.AssetImportTask()
task.filename = str(root / 'generated-fbx/water/T_wave_normal.png')
task.destination_path = folder
task.destination_name = 'T_wave_normal'
task.automated = True
task.replace_existing = True
task.save = True
unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
texture = unreal.load_asset(folder + '/T_wave_normal')
texture.set_editor_property('compression_settings', unreal.TextureCompressionSettings.TC_NORMALMAP)
texture.set_editor_property('srgb', False)
unreal.EditorAssetLibrary.save_loaded_asset(texture)

position = node(unreal.MaterialExpressionWorldPosition, -1900, 0)
xy = node(unreal.MaterialExpressionComponentMask, -1700, 0)
xy.set_editor_property('r', True)
xy.set_editor_property('g', True)
xy.set_editor_property('b', False)
xy.set_editor_property('a', False)
wire(position, xy, 'Input')
def normal_sample(scale_value, speed_x, speed_y, y):
    uv = scale(xy, scale_value, -1500, y)
    pan = node(unreal.MaterialExpressionPanner, -1250, y)
    wire(uv, pan, 'Coordinate')
    pan.set_editor_property('speed_x', speed_x)
    pan.set_editor_property('speed_y', speed_y)
    sample = node(unreal.MaterialExpressionTextureSample, -1000, y)
    sample.set_editor_property('texture', texture)
    sample.set_editor_property('sampler_type', unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL)
    wire(pan, sample, 'Coordinates')
    return sample

a = normal_sample(.00012, .006, .002, -200)
b = normal_sample(.000207, -.003, .005, -600)
na = scale(a, .72, -730, -200)
nb = scale(b, .28, -730, -600)
normal = node(unreal.MaterialExpressionAdd, -480, -400)
wire(na, normal, 'A')
wire(nb, normal, 'B')
lib.connect_material_property(normal, '', unreal.MaterialProperty.MP_NORMAL)
for value, prop, y in [
    (.68, unreal.MaterialProperty.MP_ROUGHNESS, 1050),
    (.22, unreal.MaterialProperty.MP_SPECULAR, 1150),
    (0, unreal.MaterialProperty.MP_METALLIC, 1250),
]:
    lib.connect_material_property(const(value, -100, y), '', prop)
lib.recompile_material(mat)
unreal.EditorAssetLibrary.save_loaded_asset(mat)
unreal.log('HEX_COASTAL_WATER_MATERIAL ' + path)
