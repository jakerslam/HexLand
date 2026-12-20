"""Build an opt-in stylized ocean material without changing the approved baseline."""
import unreal

lib = unreal.MaterialEditingLibrary
folder = '/Game/HexLand/WaterStudy'
name = 'M_ocean_study'
unreal.EditorAssetLibrary.make_directory(folder)
path = folder + '/' + name
mat = unreal.load_asset(path) if unreal.EditorAssetLibrary.does_asset_exist(path) else None
if not mat:
    mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
        name, folder, unreal.Material, unreal.MaterialFactoryNew())
lib.delete_all_material_expressions(mat)
def node(cls, x, y):
    return lib.create_material_expression(mat, cls, x, y)
def constant(value, x, y):
    n = node(unreal.MaterialExpressionConstant, x, y)
    n.set_editor_property('r', value)
    return n
def color(rgb, x, y):
    n = node(unreal.MaterialExpressionConstant3Vector, x, y)
    n.set_editor_property('constant', unreal.LinearColor(*rgb, 1))
    return n
def connect(a, b, pin):
    lib.connect_material_expressions(a, '', b, pin)
def multiply(a, value, x, y):
    n = node(unreal.MaterialExpressionMultiply, x, y)
    connect(a, n, 'A')
    n.set_editor_property('const_b', value)
    return n

position = node(unreal.MaterialExpressionWorldPosition, -1700, 0)
time = node(unreal.MaterialExpressionTime, -1700, 600)
variation = node(unreal.MaterialExpressionNoise, -1450, 850)
variation.set_editor_property('scale', .0012)
variation.set_editor_property('levels', 3)
connect(position, variation, 'Position')
warp = multiply(variation, 1.7, -1220, 850)
def wave(direction, frequency, speed, y):
    dot = node(unreal.MaterialExpressionDotProduct, -1450, y)
    connect(position, dot, 'A')
    vector = color(direction, -1700, y + 180)
    connect(vector, dot, 'B')
    scaled = multiply(dot, frequency, -1230, y)
    drift = multiply(time, speed, -1230, y + 110)
    phase = node(unreal.MaterialExpressionAdd, -1000, y)
    connect(scaled, phase, 'A')
    connect(drift, phase, 'B')
    distorted = node(unreal.MaterialExpressionAdd, -800, y)
    connect(phase, distorted, 'A')
    connect(warp, distorted, 'B')
    sine = node(unreal.MaterialExpressionSine, -600, y)
    connect(distorted, sine, 'Input')
    return sine
# World units are centimeters. Broad waves remain legible at the strategic camera.
a = wave((1, .38, 0), .009, .075, 0)
b = wave((-.25, 1, 0), .013, -.055, -450)

mix = node(unreal.MaterialExpressionLinearInterpolate, -420, 450)
connect(color((.018, .075, .115), -650, 650), mix, 'A')
connect(color((.028, .095, .145), -650, 530), mix, 'B')
# Convert the broad sine from [-1,1] to [0,1].
half = multiply(variation, .5, -590, 350)
bias = node(unreal.MaterialExpressionAdd, -450, 330)
connect(half, bias, 'A')
bias.set_editor_property('const_b', .5)
connect(bias, mix, 'Alpha')
lib.connect_material_property(mix, '', unreal.MaterialProperty.MP_BASE_COLOR)
nx = multiply(a, .07, -560, -30)
ny = multiply(b, .06, -560, -450)
xy = node(unreal.MaterialExpressionAppendVector, -340, -250)
connect(nx, xy, 'A')
connect(ny, xy, 'B')
normal = node(unreal.MaterialExpressionAppendVector, -100, -250)
connect(xy, normal, 'A')
connect(constant(1, -340, -100), normal, 'B')
lib.connect_material_property(normal, '', unreal.MaterialProperty.MP_NORMAL)
for value, prop, y in [
    (.72, unreal.MaterialProperty.MP_ROUGHNESS, 850),
    (.18, unreal.MaterialProperty.MP_SPECULAR, 960),
    (0, unreal.MaterialProperty.MP_METALLIC, 1070),
]:
    lib.connect_material_property(constant(value, -100, y), '', prop)
lib.recompile_material(mat)
unreal.EditorAssetLibrary.save_loaded_asset(mat)
unreal.log('HexLand ocean study saved: ' + path)
