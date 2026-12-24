"""Prepared UE 5.9 editor job; native execution remains required."""
import hashlib
import json
import os
from pathlib import Path
import unreal

source = Path(os.environ['HEX_RIVERBANK_TEXTURES']).resolve()
root = Path(__file__).resolve().parent
dest = '/Game/HexLand/RiverBankStudy'
assets = unreal.EditorAssetLibrary
tools = unreal.AssetToolsHelpers.get_asset_tools()
lib = unreal.MaterialEditingLibrary
channels = {'BaseColor': 'SAMPLERTYPE_COLOR', 'NormalDX': 'SAMPLERTYPE_NORMAL',
            'Roughness': 'SAMPLERTYPE_LINEAR_COLOR', 'AO': 'SAMPLERTYPE_LINEAR_COLOR'}
manifests = []
for identifier in ('river_small_rocks', 'brown_mud_rocks_01'):
    data = json.loads((root/(identifier+'.json')).read_text())
    folder = dest+'/'+identifier
    for key, entry in data['maps'].items():
        raw = (source/identifier/entry['file']).read_bytes()
        assert hashlib.sha256(raw).hexdigest() == entry['sha256'], (identifier,key)
    for name in ['T_'+k for k in channels] + ['M_bank']:
        assert not assets.does_asset_exist(folder+'/'+name), 'Refusing to replace '+folder+'/'+name
    manifests.append(data)

for data in manifests:
    identifier = data['id']
    folder = dest+'/'+identifier
    assets.make_directory(folder)
    textures = {}
    for key, sampler in channels.items():
        task = unreal.AssetImportTask()
        task.filename = str(source/identifier/data['maps'][key]['file'])
        task.destination_path = folder
        task.destination_name = 'T_'+key
        task.automated = True
        task.replace_existing = False
        task.save = True
        tools.import_asset_tasks([task])
        texture = unreal.load_asset(folder+'/T_'+key)
        assert isinstance(texture, unreal.Texture2D), (identifier,key)
        if key == 'NormalDX':
            texture.set_editor_property('compression_settings', unreal.TextureCompressionSettings.TC_NORMALMAP)
            texture.set_editor_property('flip_green_channel', False)  # source is already DirectX
        texture.set_editor_property('srgb', key == 'BaseColor')
        assets.save_loaded_asset(texture)
        textures[key] = texture

    material = tools.create_asset('M_bank', folder, unreal.Material, unreal.MaterialFactoryNew())
    assert material
    def node(cls, x, y):
        return lib.create_material_expression(material, cls, x, y)
    def link(a, out, b, pin):
        assert lib.connect_material_expressions(a, out, b, pin), (a,out,b,pin)
    def scalar(value, x, y):
        n = node(unreal.MaterialExpressionConstant, x, y)
        n.set_editor_property('r', value)
        return n
    uv = node(unreal.MaterialExpressionTextureCoordinate, -1000, 0)
    scaled = node(unreal.MaterialExpressionMultiply, -780, 0)
    link(uv, '', scaled, 'A')
    # Native river UV0 is Point.XY / 1000 cm, i.e. one repeat per 10 m.
    link(scalar(10/data['repeat_m'], -1000, 180), '', scaled, 'B')
    samples = {}
    for index, (key, sampler) in enumerate(channels.items()):
        n = node(unreal.MaterialExpressionTextureSample, -550, index*300)
        n.set_editor_property('texture', textures[key])
        n.set_editor_property('sampler_type', getattr(unreal.MaterialSamplerType, sampler))
        link(scaled, '', n, 'Coordinates')
        samples[key] = n
    tint = node(unreal.MaterialExpressionConstant3Vector, -500, -320)
    tint.set_editor_property('constant', unreal.LinearColor(*data['tint_linear'], 1))
    blend = node(unreal.MaterialExpressionLinearInterpolate, -180, 0)
    link(tint, '', blend, 'A')
    link(samples['BaseColor'], 'RGB', blend, 'B')
    link(scalar(data['texture_influence'], -500, -160), '', blend, 'Alpha')
    for expression, output, prop in [
        (blend,'',unreal.MaterialProperty.MP_BASE_COLOR),
        (samples['NormalDX'],'RGB',unreal.MaterialProperty.MP_NORMAL),
        (samples['Roughness'],'R',unreal.MaterialProperty.MP_ROUGHNESS),
        (samples['AO'],'R',unreal.MaterialProperty.MP_AMBIENT_OCCLUSION),
    ]:
        assert lib.connect_material_property(expression, output, prop), prop
    lib.recompile_material(material)
    assert assets.save_loaded_asset(material), identifier
    unreal.log('Hex river bank prepared: '+folder+'/M_bank')

unreal.log('HEX_RIVERBANK_MATERIALS_COMPLETE')
