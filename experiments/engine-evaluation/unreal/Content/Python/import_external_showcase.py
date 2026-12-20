"""Import licensed external resources and build an isolated visual study."""
import json
import math
from pathlib import Path
import unreal

root=Path(unreal.Paths.project_dir()).resolve()
tools=unreal.AssetToolsHelpers.get_asset_tools()
lib=unreal.MaterialEditingLibrary
assets=unreal.EditorAssetLibrary
folder='/Game/HexLand/AcquiredMaterials'
assets.make_directory(folder)
manifest=json.loads((root/'acquired/materials/polyhaven-manifest.json').read_text())
textures={}
for entry in manifest:
    name=entry['id']
    textures[name]={}
    dest=folder+'/'+name
    assets.make_directory(dest)
    for channel,info in entry['maps'].items():
        source=root/'acquired/materials'/info['file']
        existing=unreal.load_asset(dest+'/T_'+name+'_'+channel) if assets.does_asset_exist(dest+'/T_'+name+'_'+channel) else None
        if existing:
            textures[name][channel]=existing
            continue
        task=unreal.AssetImportTask()
        task.filename=str(source)
        task.destination_path=dest
        task.destination_name='T_'+name+'_'+channel
        task.automated=True
        task.replace_existing=True
        task.save=True
        tools.import_asset_tasks([task])
        texture=unreal.load_asset(dest+'/T_'+name+'_'+channel)
        assert isinstance(texture,unreal.Texture2D), (name,channel)
        if channel=='Normal':
            texture.set_editor_property('compression_settings',unreal.TextureCompressionSettings.TC_NORMALMAP)
        if channel!='BaseColor':
            texture.set_editor_property('srgb',False)
        assets.save_loaded_asset(texture)
        textures[name][channel]=texture

def build_material(name, channels, tint, amount, world_uv=True, terrain=False):
    path=folder+'/M_'+name
    if assets.does_asset_exist(path):
        return unreal.load_asset(path)
    m=tools.create_asset('M_'+name,folder,unreal.Material,unreal.MaterialFactoryNew())
    def node(cls,x,y): return lib.create_material_expression(m,cls,x,y)
    def wire(a,b,p='',out=''): lib.connect_material_expressions(a,out,b,p)
    def scalar(value,x,y):
        n=node(unreal.MaterialExpressionConstant,x,y)
        n.set_editor_property('r',value)
        return n
    def color(rgb,x,y):
        n=node(unreal.MaterialExpressionConstant3Vector,x,y)
        n.set_editor_property('constant',unreal.LinearColor(*rgb,1))
        return n
    def blend(a,b,alpha,x,y):
        n=node(unreal.MaterialExpressionLinearInterpolate,x,y)
        wire(a,n,'A');wire(b,n,'B');wire(alpha,n,'Alpha')
        return n
    pos=node(unreal.MaterialExpressionWorldPosition,-1500,0)
    uv=None
    if world_uv:
        mask=node(unreal.MaterialExpressionComponentMask,-1300,0)
        mask.set_editor_property('r',True);mask.set_editor_property('g',True)
        mask.set_editor_property('b',False);mask.set_editor_property('a',False)
        wire(pos,mask)
        uv=node(unreal.MaterialExpressionMultiply,-1100,0)
        wire(mask,uv,'A');wire(scalar(.0025,-1300,200),uv,'B')
    def sample(asset,channel,y):
        n=node(unreal.MaterialExpressionTextureSample,-800,y)
        n.set_editor_property('texture',textures[asset][channel])
        if channel=='Normal':
            n.set_editor_property('sampler_type',unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL)
        elif channel!='BaseColor':
            n.set_editor_property('sampler_type',unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR)
        if uv: wire(uv,n,'Coordinates')
        return n
    base=sample(channels,'BaseColor',0)
    painted=blend(color(tint,-800,-220),base,scalar(amount,-800,-430),-450,0)
    ao=sample(channels,'AO',450)
    ao_gain=blend(scalar(1,-450,550),ao,scalar(.22,-450,700),-200,450)
    shaded=node(unreal.MaterialExpressionMultiply,50,0)
    wire(painted,shaded,'A');wire(ao_gain,shaded,'B')
    normal=sample(channels,'Normal',900)
    rough=sample(channels,'Roughness',1150)
    if terrain:
        rock=sample('rock_face','BaseColor',1400)
        rock_tint=blend(color((.21,.19,.15),-800,1600),rock,scalar(.35,-800,1800),-450,1450)
        z=node(unreal.MaterialExpressionComponentMask,-1200,2000)
        z.set_editor_property('r',False);z.set_editor_property('g',False)
        z.set_editor_property('b',True);z.set_editor_property('a',False)
        wire(pos,z)
        high=node(unreal.MaterialExpressionMultiply,-950,2000)
        wire(z,high,'A');wire(scalar(.001,-1200,2200),high,'B')
        shift=node(unreal.MaterialExpressionAdd,-700,2000)
        wire(high,shift,'A');wire(scalar(-1.1,-950,2200),shift,'B')
        sat=node(unreal.MaterialExpressionSaturate,-450,2000);wire(shift,sat)
        shaded=blend(shaded,rock_tint,sat,300,0)
        shore=node(unreal.MaterialExpressionMultiply,-950,2500)
        wire(z,shore,'A');wire(scalar(-.005,-1200,2650),shore,'B')
        offset=node(unreal.MaterialExpressionAdd,-700,2500)
        wire(shore,offset,'A');wire(scalar(1.5,-950,2650),offset,'B')
        ss=node(unreal.MaterialExpressionSaturate,-450,2500);wire(offset,ss)
        shaded=blend(shaded,color((.53,.39,.19),0,2700),ss,550,0)
    lib.connect_material_property(shaded,'',unreal.MaterialProperty.MP_BASE_COLOR)
    lib.connect_material_property(normal,'RGB',unreal.MaterialProperty.MP_NORMAL)
    lib.connect_material_property(rough,'R',unreal.MaterialProperty.MP_ROUGHNESS)
    lib.recompile_material(m)
    assets.save_loaded_asset(m)
    return m

ground=build_material('PolyGround','grass_ground',(.12,.23,.045),.42,terrain=True)
pathmat=build_material('PolyPath','grass_path_2',(.24,.15,.065),.35)
build_material('PolyRock','rock_face',(.22,.20,.16),.45)
build_material('PolyWall','plastered_stone_wall',(.55,.44,.29),.38,world_uv=False)
build_material('PolyRoof','roof_tiles',(.17,.25,.30),.35,world_uv=False)

arch=root/'acquired/architecture/fbx'
for f in sorted(arch.glob('*.fbx')):
    if assets.does_asset_exist('/Game/HexLand/AcquiredArchitecture/Castle/'+f.stem.replace('-','_')):
        continue
    task=unreal.AssetImportTask()
    task.filename=str(f)
    task.destination_path='/Game/HexLand/AcquiredArchitecture/Castle'
    task.destination_name=f.stem.replace('-','_')
    task.automated=True;task.replace_existing=True;task.save=True
    ui=unreal.FbxImportUI()
    ui.import_mesh=True;ui.import_as_skeletal=False;ui.import_animations=False
    ui.import_materials=True;ui.import_textures=True
    task.options=ui
    tools.import_asset_tasks([task])
    unreal.log('HEX_EXTERNAL_ARCH '+f.stem+' '+str(task.imported_object_paths))

source='/Game/Tournament/Island_hybrid_woodland_v7'
dest='/Game/Tournament/Island_external_showcase'
if not assets.does_asset_exist(dest):
    world=assets.duplicate_asset(source,dest)
    assert world, 'Map duplication failed'
    assert assets.save_loaded_asset(world), 'Could not save duplicated world'
levels=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
assert levels.load_level(dest)
counts={}
for actor in actors.get_all_level_actors():
    if not isinstance(actor,unreal.StaticMeshActor): continue
    comp=actor.static_mesh_component
    mesh=comp.get_editor_property('static_mesh')
    if not mesh: continue
    name=mesh.get_name()
    if name=='TournamentTerrainV5':
        for i in range(len(mesh.get_editor_property('static_materials'))):
            comp.set_material(i,ground)
        counts['terrain']=counts.get('terrain',0)+1
    if name=='WoodlandPaths':
        comp.set_material(0,pathmat)
        counts['path']=counts.get('path',0)+1
assert counts.get('terrain') and counts.get('path'),str(counts)
# A small acquired castle courtyard beside the approach.
def height(x,y):
    coast=145+22*math.sin(y/44)+8*math.sin(y/17)
    shore=max(-1,min(1,min((coast-x)/20,(x+220+12*math.sin(y/32))/24,(175-abs(y))/24)))
    mountain=48*math.exp(-((x+143)/48)**2-((y-90)/54)**2)*(1+0.13*math.sin(x/8+y/13)*math.cos(y/10)+0.05*math.sin(x/3-y/5))
    hills=3*math.sin(x/25)*math.cos(y/29)+1.4*math.sin(x/13+y/19)
    river=abs(x-(25-1.1252677*y-.00365459*y*y))
    channel=max(0,1-river/9) if -165<y<110 else 0
    return -4+(8+hills+mountain)*max(0,shore)-7*channel if shore>0 else -4+shore*8
def place(name,x,y,yaw):
    mesh=unreal.load_asset('/Game/HexLand/AcquiredArchitecture/Castle/'+name)
    assert isinstance(mesh,unreal.StaticMesh),name
    bounds=mesh.get_bounds()
    actor=actors.spawn_actor_from_class(unreal.StaticMeshActor,
        unreal.Vector(x*100,y*100,height(x,y)*100-(bounds.origin.z-bounds.box_extent.z)),
        unreal.Rotator(pitch=0,yaw=yaw,roll=0))
    actor.static_mesh_component.set_static_mesh(mesh)
    actor.set_actor_label('Acquired castle '+name)
# Only add once when resuming a partially saved study.
if not any(a.get_actor_label().startswith('Acquired castle ') for a in actors.get_all_level_actors()):
    for name,x,y,yaw in [('wall',-87,22,0),('wall',-82,22,0),
                         ('wall_corner',-77,22,0),('tower_square',-87,26,0),
                         ('gate',-82,27,180),('bridge_straight',-82,30,90)]:
        place(name,x,y,yaw)
unreal.EditorLoadingAndSavingUtils.save_current_level()
unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True,True) if hasattr(unreal.EditorLoadingAndSavingUtils,'save_dirty_packages') else None
unreal.log('HEX_EXTERNAL_COMPLETE '+str(counts))
