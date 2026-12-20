"""Build native and hybrid maps in the full editor after importing KayKit."""
from pathlib import Path
import json, os, runpy, unreal

project = Path(unreal.Paths.project_dir()).resolve()
generator = project / 'Content/Python/create_tournament_island.py'
kay = lambda name: '/Game/Tournament/KayKit/' + name
native = {
    'hexland_village': 'building_home_A_green',
    'hexland_city': 'building_castle_green',
    'hexland_town_hall': 'building_tavern_green',
    'hexland_windmill': 'building_windmill_green',
    'hexland_marketplace': 'building_market_green',
    'harbor': 'building_watermill_green',
    'hexland_port_dock': 'building_bridge_A',
    'farmland': 'building_grain',
    'forest': 'trees_A_medium',
    'market_stall': 'building_market_green',
    'crate': 'crate_A_big',
    'barrel': 'barrel',
    'rock': 'rock_single_A',
}
hybrid = {
    'forest': 'trees_B_medium',
    'market_stall': 'building_market_green',
    'crate': 'crate_A_big',
    'barrel': 'barrel',
    'rock': 'rock_single_A',
}
field_path='/Game/Tournament/Terrain/TournamentFields'
if not unreal.EditorAssetLibrary.does_asset_exist(field_path):
    task=unreal.AssetImportTask()
    task.filename=str(project/'tournament/HexTournamentFields.fbx')
    task.destination_path='/Game/Tournament/Terrain'
    task.destination_name='TournamentFields'
    task.automated=True
    task.save=True
    ui=unreal.FbxImportUI()
    ui.import_mesh=True
    ui.import_as_skeletal=False
    ui.import_materials=True
    ui.import_textures=False
    ui.static_mesh_import_data.combine_meshes=True
    task.options=ui
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
assert isinstance(unreal.load_asset(field_path),unreal.StaticMesh)
# Shared original grass patch and painted terrain grain.
grass_path='/Game/Tournament/Terrain/TournamentGrassV2'
for filename, name in [('HexTournamentGrassV2.fbx','TournamentGrassV2'),('ground-grain.png','T_GroundGrain')]:
    dest='/Game/Tournament/Terrain/'+name
    if not unreal.EditorAssetLibrary.does_asset_exist(dest):
        task=unreal.AssetImportTask()
        task.filename=str(project/'tournament'/filename)
        task.destination_path='/Game/Tournament/Terrain'
        task.destination_name=name
        task.automated=True
        task.save=True
        if filename.endswith('.fbx'):
            ui=unreal.FbxImportUI()
            ui.import_mesh=True
            ui.import_as_skeletal=False
            ui.import_materials=False
            ui.import_textures=False
            ui.static_mesh_import_data.combine_meshes=True
            task.options=ui
        unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
assert isinstance(unreal.load_asset(grass_path),unreal.StaticMesh)
texture=unreal.load_asset('/Game/Tournament/Terrain/T_GroundGrain')
texture.set_editor_property('srgb',False)
unreal.EditorAssetLibrary.save_loaded_asset(texture)
grass_mat_path='/Game/Tournament/Materials/GrassBlades'
if not unreal.EditorAssetLibrary.does_asset_exist(grass_mat_path):
    lib=unreal.MaterialEditingLibrary
    m=unreal.AssetToolsHelpers.get_asset_tools().create_asset('GrassBlades','/Game/Tournament/Materials',unreal.Material,unreal.MaterialFactoryNew())
    m.set_editor_property('two_sided',True)
    n=lib.create_material_expression(m,unreal.MaterialExpressionConstant3Vector,-350,0)
    n.set_editor_property('constant',unreal.LinearColor(.17,.30,.055,1))
    lib.connect_material_property(n,'',unreal.MaterialProperty.MP_BASE_COLOR)
    lib.recompile_material(m)
    unreal.EditorAssetLibrary.save_loaded_asset(m)
grass=unreal.load_asset(grass_path)
grass.set_material(0,unreal.load_asset(grass_mat_path))
unreal.EditorAssetLibrary.save_loaded_asset(grass)
for variant, mapping in [('native', native), ('hybrid', hybrid)]:
    level = '/Game/Tournament/Island_' + variant + '_v6'
    if unreal.EditorAssetLibrary.does_asset_exist(level):
        raise RuntimeError('Level already exists: ' + level)
    os.environ['HEX_TOURNAMENT_LEVEL_SUFFIX'] = '_v6'
    os.environ['HEX_TOURNAMENT_VARIANT'] = variant
    paths = {k: kay(v) for k, v in mapping.items()}
    paths['farmland'] = field_path
    paths['grass'] = grass_path
    paths['home_alt'] = kay('building_home_A_blue')
    paths['home_b'] = kay('building_home_B_green')
    paths['well'] = kay('building_well_green')
    paths['lumbermill'] = kay('building_lumbermill_green')
    os.environ['HEX_TOURNAMENT_ASSETS'] = json.dumps(paths)
    runpy.run_path(str(generator), run_name='__main__')
unreal.log('TOURNAMENT_VARIANTS_COMPLETE')
