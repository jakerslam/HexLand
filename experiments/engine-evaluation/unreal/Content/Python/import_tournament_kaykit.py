"""Import the selected CC0 KayKit source meshes and shared palette."""
from pathlib import Path
import unreal

project = Path(unreal.Paths.project_dir()).resolve()
source = project / 'tournament/KayKit'
folder = '/Game/Tournament/KayKit'
tools = unreal.AssetToolsHelpers.get_asset_tools()
lib = unreal.MaterialEditingLibrary

def import_file(file, name):
    task = unreal.AssetImportTask()
    task.filename = str(file)
    task.destination_path = folder
    task.destination_name = name
    task.automated = True
    task.replace_existing = True
    task.save = True
    if file.suffix.lower() == '.fbx':
        ui = unreal.FbxImportUI()
        ui.import_mesh = True
        ui.import_as_skeletal = False
        ui.import_animations = False
        ui.import_materials = False
        ui.import_textures = False
        ui.static_mesh_import_data.combine_meshes = True
        task.options = ui
    tools.import_asset_tasks([task])
    return unreal.load_asset(folder + '/' + name)

palette = import_file(source / 'hexagons_medieval.png', 'T_KayKitPalette')
assert isinstance(palette, unreal.Texture2D)
path = folder + '/M_KayKitPalette'
material = unreal.load_asset(path) if unreal.EditorAssetLibrary.does_asset_exist(path) else None
if material:
    lib.delete_all_material_expressions(material)
else:
    material = tools.create_asset('M_KayKitPalette', folder, unreal.Material, unreal.MaterialFactoryNew())
sample = lib.create_material_expression(material, unreal.MaterialExpressionTextureSample, -350, 0)
sample.set_editor_property('texture', palette)
lib.connect_material_property(sample, 'RGB', unreal.MaterialProperty.MP_BASE_COLOR)
rough = lib.create_material_expression(material, unreal.MaterialExpressionConstant, -350, 180)
rough.set_editor_property('r', 0.83)
lib.connect_material_property(rough, '', unreal.MaterialProperty.MP_ROUGHNESS)
lib.recompile_material(material)
unreal.EditorAssetLibrary.save_loaded_asset(material)
for file in sorted(source.glob('*.fbx')):
    mesh = import_file(file, file.stem)
    assert isinstance(mesh, unreal.StaticMesh), 'Import failed: ' + file.name
    for index in range(len(mesh.get_editor_property('static_materials'))):
        mesh.set_material(index, material)
    unreal.EditorAssetLibrary.save_loaded_asset(mesh)
unreal.log('TOURNAMENT_KAYKIT_IMPORT_COMPLETE')
