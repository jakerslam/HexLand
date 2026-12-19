"""Create or update reusable world-space ground and foliage materials."""
import unreal
lib=unreal.MaterialEditingLibrary
dest='/Game/Generated/Ground'
unreal.EditorAssetLibrary.make_directory(dest)
palette={'mountain':'657a58','clay':'aa7046','forest':'436b40','farmland':'b79742',
         'pasture':'86a65b','lake':'438ea4','desert':'c9a76d','bark':'735137','leaves':'527d43','pine':'37634b'}
def color(hexcode,factor):
    def linear(v):
        v=v/255
        return (v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4)*factor
    return unreal.LinearColor(*[linear(int(hexcode[i:i+2],16)) for i in (0,2,4)],1)
for name,hexcode in palette.items():
    path=dest+'/M_'+name
    mat=unreal.load_asset(path) if unreal.EditorAssetLibrary.does_asset_exist(path) else None
    if mat:
        lib.delete_all_material_expressions(mat)
    else:
        mat=unreal.AssetToolsHelpers.get_asset_tools().create_asset('M_'+name,dest,unreal.Material,unreal.MaterialFactoryNew())
    foliage=name in ('bark','leaves','pine')
    if foliage:
        mat.set_editor_property('two_sided',True)
        mat.set_editor_property('used_with_instanced_static_meshes',True)
    node=lambda cls,x,y:lib.create_material_expression(mat,cls,x,y)
    noise=node(unreal.MaterialExpressionNoise,-700,0)
    noise.set_editor_property('scale',.003 if name!='lake' else .006)
    noise.set_editor_property('levels',3)
    blend=node(unreal.MaterialExpressionSaturate,-450,0)
    lib.connect_material_expressions(noise,'',blend,'')
    low=node(unreal.MaterialExpressionConstant3Vector,-420,180)
    high=node(unreal.MaterialExpressionConstant3Vector,-420,340)
    low.set_editor_property('constant',color(hexcode,.88))
    high.set_editor_property('constant',color(hexcode,1.10))
    mix=node(unreal.MaterialExpressionLinearInterpolate,-160,0)
    lib.connect_material_expressions(low,'',mix,'A')
    lib.connect_material_expressions(high,'',mix,'B')
    lib.connect_material_expressions(blend,'',mix,'Alpha')
    lib.connect_material_property(mix,'',unreal.MaterialProperty.MP_BASE_COLOR)
    rough=node(unreal.MaterialExpressionConstant,-160,260)
    rough.set_editor_property('r',.24 if name=='lake' else .86)
    lib.connect_material_property(rough,'',unreal.MaterialProperty.MP_ROUGHNESS)
    lib.recompile_material(mat)
    unreal.EditorAssetLibrary.save_loaded_asset(mat)
unreal.log('HexLand ground materials created')
