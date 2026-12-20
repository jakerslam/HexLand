"""Build the isolated tournament island in the full Unreal Editor.
Optional HEX_TOURNAMENT_VARIANT=hybrid selects imported external assets via
HEX_TOURNAMENT_ASSETS, a JSON map of asset names to /Game paths.
"""
import unreal, math, random, os, json
from pathlib import Path

project=Path(unreal.Paths.project_dir()).resolve()
source=project/'tournament/HexTournamentTerrainV5.fbx'
content=project/'Content'
variant=os.environ.get('HEX_TOURNAMENT_VARIANT','hybrid')
level='/Game/Tournament/Island_'+variant+os.environ.get('HEX_TOURNAMENT_LEVEL_SUFFIX','_woodland_v7')
levels=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
tools=unreal.AssetToolsHelpers.get_asset_tools()
terrain_path='/Game/Tournament/Terrain/TournamentTerrainV5'
if not unreal.EditorAssetLibrary.does_asset_exist(terrain_path):
    task=unreal.AssetImportTask()
    task.filename=str(source)
    task.destination_path='/Game/Tournament/Terrain'
    task.destination_name='TournamentTerrainV5'
    task.automated=True
    task.save=True
    ui=unreal.FbxImportUI()
    ui.import_mesh=True
    ui.import_as_skeletal=False
    ui.import_animations=False
    task.options=ui
    tools.import_asset_tasks([task])
terrain=unreal.load_asset(terrain_path)
assert isinstance(terrain,unreal.StaticMesh), 'Terrain import failed'
try:
    body=terrain.get_editor_property('body_setup')
    body.set_editor_property('collision_trace_flag',unreal.CollisionTraceFlag.CTF_USE_COMPLEX_AS_SIMPLE)
    unreal.EditorAssetLibrary.save_loaded_asset(terrain)
except Exception as exc:
    unreal.log_warning('Terrain collision configuration: '+str(exc))
if unreal.EditorAssetLibrary.does_asset_exist(level):
    raise RuntimeError('Level already exists: '+level)
assert levels.new_level(level)
def vec(x,y,z): return unreal.Vector(x*100,y*100,z*100)
def spawn(cls,x,y,z,rot=None):
    return actors.spawn_actor_from_class(cls,vec(x,y,z),rot or unreal.Rotator())
def mesh_at(mesh,x,y,z,scale=(1,1,1),yaw=0):
    actor=spawn(unreal.StaticMeshActor,x,y,z,unreal.Rotator(pitch=0,yaw=yaw,roll=0))
    actor.static_mesh_component.set_static_mesh(mesh)
    actor.set_actor_scale3d(unreal.Vector(*scale))
    return actor
terrain_actor=mesh_at(terrain,0,0,0,(1,-1,1))
def height(x,y):
    coast=145+22*math.sin(y/44)+8*math.sin(y/17)
    shore=max(-1,min(1,min((coast-x)/20,(x+220+12*math.sin(y/32))/24,(175-abs(y))/24)))
    mountain=48*math.exp(-((x+143)/48)**2-((y-90)/54)**2)*(1+0.13*math.sin(x/8+y/13)*math.cos(y/10)+0.05*math.sin(x/3-y/5))
    hills=3*math.sin(x/25)*math.cos(y/29)+1.4*math.sin(x/13+y/19)
    river=abs(x-(25-1.1252677*y-.00365459*y*y))
    channel=max(0,1-river/9) if -165<y<110 else 0
    return -4+(8+hills+mountain)*max(0,shore)-7*channel if shore>0 else -4+shore*8
def material(name,color,rough):
    path='/Game/Tournament/Materials/'+name
    if unreal.EditorAssetLibrary.does_asset_exist(path): return unreal.load_asset(path)
    m=tools.create_asset(name,'/Game/Tournament/Materials',unreal.Material,unreal.MaterialFactoryNew())
    lib=unreal.MaterialEditingLibrary
    node=lib.create_material_expression(m,unreal.MaterialExpressionConstant3Vector,-400,0)
    node.set_editor_property('constant',unreal.LinearColor(*color,1))
    lib.connect_material_property(node,'',unreal.MaterialProperty.MP_BASE_COLOR)
    r=lib.create_material_expression(m,unreal.MaterialExpressionConstant,-400,180)
    r.set_editor_property('r',rough)
    lib.connect_material_property(r,'',unreal.MaterialProperty.MP_ROUGHNESS)
    lib.recompile_material(m)
    unreal.EditorAssetLibrary.save_loaded_asset(m)
    return m
def terrain_material():
    path='/Game/Tournament/Materials/M_IslandTerrainV3'
    if unreal.EditorAssetLibrary.does_asset_exist(path): return unreal.load_asset(path)
    m=tools.create_asset('M_IslandTerrainV3','/Game/Tournament/Materials',unreal.Material,unreal.MaterialFactoryNew())
    lib=unreal.MaterialEditingLibrary
    def node(cls,x,y): return lib.create_material_expression(m,cls,x,y)
    def wire(a,b,p): lib.connect_material_expressions(a,'',b,p)
    def constant(value,x,y):
        n=node(unreal.MaterialExpressionConstant,x,y)
        n.set_editor_property('r',value)
        return n
    def color(rgb,x,y):
        n=node(unreal.MaterialExpressionConstant3Vector,x,y)
        n.set_editor_property('constant',unreal.LinearColor(*rgb,1))
        return n
    def lerp(a,b,alpha,x,y):
        n=node(unreal.MaterialExpressionLinearInterpolate,x,y)
        wire(a,n,'A'); wire(b,n,'B'); wire(alpha,n,'Alpha')
        return n
    def mul(a,b,x,y):
        n=node(unreal.MaterialExpressionMultiply,x,y)
        wire(a,n,'A'); wire(b,n,'B')
        return n
    def add(a,b,x,y):
        n=node(unreal.MaterialExpressionAdd,x,y)
        wire(a,n,'A'); wire(b,n,'B')
        return n
    def sat(a,x,y):
        n=node(unreal.MaterialExpressionSaturate,x,y); wire(a,n,''); return n
    pos=node(unreal.MaterialExpressionWorldPosition,-1200,0)
    mask=node(unreal.MaterialExpressionComponentMask,-1000,200)
    mask.set_editor_property('r',False); mask.set_editor_property('g',False)
    mask.set_editor_property('b',True); mask.set_editor_property('a',False)
    wire(pos,mask,'')
    noise=node(unreal.MaterialExpressionNoise,-1000,-250)
    noise.set_editor_property('scale',0.0004)
    wire(pos,noise,'Position')
    grain=node(unreal.MaterialExpressionNoise,-1000,-450)
    grain.set_editor_property('scale',0.015)
    wire(pos,grain,'Position')
    # Restrict macro noise to a subtle colour blend.
    amplitude=mul(noise,constant(.18,-800,-1100),-550,-1100)
    macro=add(constant(.48,-550,-1250),amplitude,-320,-1100)
    grass=lerp(color((0.085,0.18,0.043),-800,-650),color((0.26,0.39,0.10),-800,-500),macro,-550,-400)
    sand=lerp(color((0.37,0.27,0.13),-800,400),color((0.68,0.54,0.29),-800,550),macro,-550,450)
    rock=lerp(color((0.17,0.16,0.13),-800,700),color((0.37,0.34,0.26),-800,850),macro,-550,750)
    shore=sat(add(constant(1.5,-800,100),mul(mask,constant(-0.005,-800,200),-550,150),-350,150),-150,150)
    high=sat(add(constant(-1.1,-800,950),mul(mask,constant(0.001,-800,1050),-550,1000),-350,1000),-150,1000)
    base=lerp(grass,sand,shore,50,0)
    surface=lerp(base,rock,high,250,0)
    xy=node(unreal.MaterialExpressionComponentMask,-1000,-650)
    xy.set_editor_property('r',True); xy.set_editor_property('g',True)
    xy.set_editor_property('b',False); xy.set_editor_property('a',False)
    wire(pos,xy,'')
    uv=mul(xy,constant(.0005,-1000,-850),-800,-850)
    tex=node(unreal.MaterialExpressionTextureSample,-550,-850)
    tex.set_editor_property('texture',unreal.load_asset('/Game/Tournament/Terrain/T_GroundGrain'))
    tex.set_editor_property('sampler_type',unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR)
    wire(uv,tex,'Coordinates')
    grain_weight=mul(tex,constant(.35,-350,-850),-100,-850)
    gain=add(constant(.69,-100,-1050),grain_weight,100,-850)
    painted=mul(surface,gain,480,0)
    lib.connect_material_property(painted,'',unreal.MaterialProperty.MP_BASE_COLOR)
    rough=add(constant(0.67,-100,1300),mul(grain,constant(0.18,-100,1400),100,1400),300,1300)
    lib.connect_material_property(rough,'',unreal.MaterialProperty.MP_ROUGHNESS)
    lib.recompile_material(m)
    unreal.EditorAssetLibrary.save_loaded_asset(m)
    return m
ground=terrain_material()
for index in range(terrain.get_num_sections(0) if hasattr(terrain,'get_num_sections') else 4):
    terrain_actor.static_mesh_component.set_material(index,ground)
water=unreal.load_asset('/Game/HexLand/WaterStudy/M_ocean_coastal') or material('TidalBlue',(0.025,0.22,0.27),0.19)
plane=unreal.load_asset('/Engine/BasicShapes/Plane')
ocean=mesh_at(plane,0,0,0,(20000,20000,1))
ocean.static_mesh_component.set_material(0,water)
# Discover complete source meshes by filename, excluding individual rig pieces.
paths={}
for p in sorted((content/'HexLand/Migrated').glob('**/StaticMeshes/*.uasset')):
    paths.setdefault(p.stem,'/Game/'+str(p.relative_to(content).with_suffix('')).replace(os.sep,'/'))
overrides=json.loads(os.environ.get('HEX_TOURNAMENT_ASSETS','{}'))
for key,value in {
 'home_alt':'building_home_A_blue','home_b':'building_home_B_green',
 'well':'building_well_green','lumbermill':'building_lumbermill_green',
 'market_stall':'building_market_green','crate':'crate_A_big','barrel':'barrel','rock':'rock_single_A'
}.items():
    overrides.setdefault(key,'/Game/Tournament/KayKit/'+value)
overrides.setdefault('grass','/Game/Tournament/Terrain/TournamentGrassV2')
overrides.setdefault('farmland','/Game/Tournament/Terrain/TournamentFields')
for name in ['Oak_A','Oak_B','Pine_A','Pine_B','Birch_A','Birch_B','Shrub_A','Shrub_B','Groundcover_A']:
    paths[name]='/Game/HexLand/Woodland/'+name
cache={}
def asset(name):
    if name not in cache:
        path=overrides.get(name,paths.get(name))
        cache[name]=unreal.load_asset(path) if path else None
    return cache[name]
def place(name,x,y,size,yaw=0,z=None):
    if name=='hexland_village' and size<15:
        name='home_alt' if int(abs(x*7+y))%3==0 else 'home_b'
    m=asset(name)
    if not isinstance(m,unreal.StaticMesh):
        unreal.log_warning('Missing tournament mesh '+name)
        return
    if variant=='native' and name=='hexland_village': size=min(size,8)
    if variant=='native' and name in ('hexland_marketplace','market_stall'): size=min(size,7)
    bounds=m.get_bounds()
    e=bounds.box_extent
    scale=size*100/max(1,2*e.x,2*e.y,2*e.z)
    # Imported pivots are retained. Lift by the bottom of the local bounds.
    bottom=bounds.origin.z-e.z
    return mesh_at(m,x,y,(height(x,y) if z is None else z)-bottom*scale/100,
                   (scale,scale,scale),yaw)
rng=random.Random(91)
# Village square, waterfront, civic hill and agricultural belt.
for name,x,y,size,yaw in [
 ('hexland_village',-35,-12,19,15),('hexland_city',-105,45,26,25),
 ('hexland_town_hall',-86,39,12,0),('hexland_windmill',-73,-47,13,20),
 ('hexland_marketplace',-14,-28,12,35),('harbor',105,-32,19,90),
 ('hexland_port_dock',133,-30,18,90),('hexland_sail_ship',160,-32,15,80),
 ('farmland',-85,-72,23,10),('farmland',-53,-77,23,10),
 ('farmland',-25,-71,23,10),('farmland',-100,-42,20,10),
 ('farmer',-32,-23,2,20),('builder',-19,-16,2,60),
 ('merchant',-12,-31,2,0),('guard',-88,34,2,0)]:
    place(name,x,y,size,yaw)
# Footpaths follow the terrain between the civic hill, village and docks.
# Import a continuous ribbon with a graded vertex-color edge.
path_asset='/Game/Tournament/Terrain/WoodlandPaths'
if not unreal.EditorAssetLibrary.does_asset_exist(path_asset):
    task=unreal.AssetImportTask()
    task.filename=str(project/'tournament/WoodlandPaths.fbx')
    task.destination_path='/Game/Tournament/Terrain'
    task.destination_name='WoodlandPaths'
    task.automated=True
    task.save=True
    ui=unreal.FbxImportUI()
    ui.import_mesh=True
    ui.import_as_skeletal=False
    ui.import_animations=False
    task.options=ui
    tools.import_asset_tasks([task])
path_mesh=unreal.load_asset(path_asset)
assert isinstance(path_mesh,unreal.StaticMesh)
path_mat='/Game/Tournament/Materials/WoodlandPathSoftSoil'
if not unreal.EditorAssetLibrary.does_asset_exist(path_mat):
    m=tools.create_asset('WoodlandPathSoftSoil','/Game/Tournament/Materials',unreal.Material,unreal.MaterialFactoryNew())
    lib=unreal.MaterialEditingLibrary
    def node(cls,x,y): return lib.create_material_expression(m,cls,x,y)
    def constant(value,x,y):
        n=node(unreal.MaterialExpressionConstant,x,y)
        n.set_editor_property('r',value)
        return n
    def tint(rgb,x,y):
        n=node(unreal.MaterialExpressionConstant3Vector,x,y)
        n.set_editor_property('constant',unreal.LinearColor(*rgb,1))
        return n
    position=node(unreal.MaterialExpressionWorldPosition,-1100,0)
    noise=node(unreal.MaterialExpressionNoise,-800,0)
    noise.set_editor_property('scale',0.002)
    noise.set_editor_property('levels',3)
    lib.connect_material_expressions(position,'',noise,'Position')
    blend=node(unreal.MaterialExpressionLinearInterpolate,-350,0)
    lib.connect_material_expressions(tint((.18,.11,.05),-800,-250),'',blend,'A')
    lib.connect_material_expressions(tint((.205,.13,.06),-800,-450),'',blend,'B')
    lib.connect_material_expressions(noise,'',blend,'Alpha')
    lib.connect_material_property(blend,'',unreal.MaterialProperty.MP_BASE_COLOR)
    lib.connect_material_property(constant(.97,-350,250),'',unreal.MaterialProperty.MP_ROUGHNESS)
    lib.connect_material_property(constant(.08,-350,450),'',unreal.MaterialProperty.MP_SPECULAR)
    lib.recompile_material(m)
    unreal.EditorAssetLibrary.save_loaded_asset(m)
path_actor=mesh_at(path_mesh,0,0,0,(1,-1,1))
path_actor.static_mesh_component.set_material(0,unreal.load_asset(path_mat))
def strip(points,width,mat,offset):
    for (x1,y1),(x2,y2) in zip(points,points[1:]):
        z1=height(x1,y1)+offset
        z2=height(x2,y2)+offset
        start,end=vec(x1,y1,z1),vec(x2,y2,z2)
        delta=end-start
        length=math.sqrt(delta.x**2+delta.y**2+delta.z**2)
        center=(start+end)*0.5
        actor=actors.spawn_actor_from_class(unreal.StaticMeshActor,center)
        actor.static_mesh_component.set_static_mesh(plane)
        actor.static_mesh_component.set_material(0,mat)
        actor.set_actor_rotation(unreal.MathLibrary.find_look_at_rotation(start,end),False)
        actor.set_actor_scale3d(unreal.Vector(length/100,width,1))
def path(a,b,n=12):
    return [(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for i in range(n+1)]
river_mat=material('RiverTeal',(0.035,0.28,0.30),0.17)
river_points=[(25-1.1252677*y-.00365459*y*y,y) for y in range(105,-166,-3)]
strip(river_points,5,river_mat,0.22)
# Bright, narrow cascades at the upland head of the stream.
foam=material('CascadeFoam',(0.48,0.78,0.75),0.32)
sphere=unreal.load_asset('/Engine/BasicShapes/Sphere')
for y in range(91,108,2):
    x=25-1.1252677*y-.00365459*y*y
    a=mesh_at(sphere,x,y,height(x,y)+0.4,(0.8,1.6,0.12))
    a.static_mesh_component.set_material(0,foam)
for name,x,y,size,yaw in [
 ('hexland_village',-48,-18,8,80),('hexland_village',-31,-29,8,160),
 ('hexland_village',-20,-6,9,30),('hexland_village',-45,2,8,190),
 ('hexland_village',-57,-3,8,65),('hexland_village',-25,10,8,90),
 ('hexland_village',-60,-29,9,100),('hexland_village',-8,-19,8,240),
 ('hexland_village',-85,55,9,30),('hexland_village',-112,30,10,20),
 ('hexland_village',-121,47,9,90),('hexland_village',-93,64,9,130),
 ('market_stall',-32,-15,4,20),('market_stall',-23,-24,4,40),
 ('crate',115,-29,2,0),('crate',118,-30,2,50),('barrel',120,-27,2,0)
]:
    place(name,x,y,size,yaw)
# Continuous woodland stands with a clear river corridor and paths.
for cx,cy,spread,count in [(-153,-34,27,85),(-128,-104,25,70),(4,83,29,85),(53,58,20,45),(-190,49,18,40)]:
    for i in range(count):
        x=rng.gauss(cx,spread*.55); y=rng.gauss(cy,spread*.55)
        if height(x,y)>1 and abs(x-(25-1.1252677*y-.00365459*y*y))>12:
            species=rng.choices(['Oak_A','Oak_B','Pine_A','Pine_B','Birch_A','Birch_B'],[3,2,3,2,2,1])[0]
            place(species,x,y,rng.uniform(6,11),rng.uniform(0,360))
# Secondary stands and exposed scree reinforce the mountain profile.
for i in range(160):
    x=rng.uniform(-195,-95); y=rng.uniform(45,140)
    z=height(x,y)
    if abs(x-(25-1.1252677*y-.00365459*y*y))<10: continue
    if 9<z<26:
        place(rng.choice(['Pine_A','Pine_B','Oak_B']),x,y,rng.uniform(5,9),rng.uniform(0,360))
    elif z>=26:
        place('rock',x,y,rng.uniform(2,5),rng.uniform(0,360))
# Village wells, a woodland mill, and close-range ground cover.
place('well',-39,-9,3,15)
place('lumbermill',-122,-83,12,65)
def segment_distance(x,y,a,b):
    dx=b[0]-a[0]; dy=b[1]-a[1]
    t=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)))
    return math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)
roads=[((-105,45),(-35,-12)),((-35,-12),(105,-32)),((-35,-12),(-73,-47)),((-73,-47),(-53,-77))]
for i in range(850):
    x=rng.uniform(-115,20); y=rng.uniform(-95,45)
    if min(segment_distance(x,y,a,b) for a,b in roads)<5: continue
    homes=[(-35,-12),(-48,-18),(-31,-29),(-20,-6),(-45,2),(-57,-3),(-25,10),(-60,-29),(-8,-19)]
    if any(math.hypot(x-hx,y-hy)<7 for hx,hy in homes): continue
    if height(x,y)>2 and abs(x-(25-1.1252677*y-.00365459*y*y))>12:
        patch=place(rng.choice(['Groundcover_A','Shrub_A','Shrub_B']),x,y,rng.uniform(0.8,2.0),rng.uniform(0,360))
        if patch: patch.static_mesh_component.set_editor_property('cast_shadow',False)
# Frame the village approach with mature trees, and support buildings on
# masonry plinths where the hillside falls away.
for name,x,y,size,yaw in [
 ('Oak_A',-63,-29,13,30),('Oak_B',-55,-37,11,100),
 ('Birch_A',-66,-15,12,80),('Pine_A',-76,-25,14,20),
 ('Oak_A',-15,14,12,45),('Oak_A',-61,-30,15,30),
 ('Pine_A',-53,-39,16,80),('Birch_A',-64,-34,13,45),
 ('Oak_A',-80,16,17,30),('Pine_A',-68,29,17,80),
 ('Birch_A',-84,12,13,45),('Oak_B',-64,32,15,100)]:
    place(name,x,y,size,yaw)
cube=unreal.load_asset('/Engine/BasicShapes/Cube')
stone=material('WoodlandFoundation',(0.26,0.23,0.17),0.95)
for x,y,sx,sy in [(-35,-12,10,9),(-48,-18,5,5),(-31,-29,5,5),
                    (-20,-6,6,6),(-45,2,5,5),(-57,-3,5,5),
                    (-25,10,5,5),(-60,-29,5,5),(-8,-19,5,5)]:
    base=mesh_at(cube,x,y,height(x,y)-3.5,(sx,sy,7.0))
    base.static_mesh_component.set_material(0,stone)
# Low foliage and stone clusters along the inspected approach.
def import_cover(name):
    path='/Game/Tournament/Terrain/'+name
    if not unreal.EditorAssetLibrary.does_asset_exist(path):
        task=unreal.AssetImportTask()
        task.filename=str(project/'tournament'/(name+'.fbx'))
        task.destination_path='/Game/Tournament/Terrain'
        task.destination_name=name
        task.automated=True
        task.save=True
        ui=unreal.FbxImportUI()
        ui.import_mesh=True
        ui.import_as_skeletal=False
        ui.import_animations=False
        task.options=ui
        tools.import_asset_tasks([task])
    mesh=unreal.load_asset(path)
    assert isinstance(mesh,unreal.StaticMesh),path
    return mesh
cover=import_cover('WoodlandUnderstory')
stones=import_cover('WoodlandStones')
leaf=unreal.load_asset('/Game/Tournament/Materials/GrassBlades')
stone=unreal.load_asset('/Game/Tournament/Materials/WoodlandFoundation')
cover.set_material(0,leaf)
stones.set_material(0,stone)
unreal.EditorAssetLibrary.save_loaded_asset(cover)
unreal.EditorAssetLibrary.save_loaded_asset(stones)
scatter=random.Random(712)
routes=[((-105,45),(-35,-12)),((-35,-12),(105,-32)),((-35,-12),(-73,-47)),((-73,-47),(-53,-77))]
def distance(x,y,a,b):
    dx=b[0]-a[0];dy=b[1]-a[1]
    t=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)))
    return math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)
for cx,cy in [(-66,17),(-75,22),(-86,29),(-95,37),(-78,35),(-61,9)]:
    for i in range(24):
        x=scatter.gauss(cx,3.1);y=scatter.gauss(cy,3.1)
        if min(distance(x,y,a,b) for a,b in routes)<2.6: continue
        if math.hypot(x+105,y-45)<15: continue
        mesh=stones if i%9==0 else cover
        scale=scatter.uniform(.65,1.35)
        obj=mesh_at(mesh,x,y,height(x,y)+.02,(scale,scale,scale),scatter.uniform(0,360))
        if mesh==cover: obj.static_mesh_component.set_editor_property('cast_shadow',False)

# Native sky, atmosphere and height fog.
sun=spawn(unreal.DirectionalLight,0,0,100,unreal.Rotator(pitch=-35,yaw=-35,roll=0))
sun_component=sun.get_component_by_class(unreal.DirectionalLightComponent)
sun_component.set_intensity(6)
try: sun_component.set_editor_property('atmosphere_sun_light',True)
except Exception as exc: unreal.log_warning('Atmosphere sun: '+str(exc))
sky=spawn(unreal.SkyLight,0,0,80)
sky.get_component_by_class(unreal.SkyLightComponent).set_intensity(1)
spawn(unreal.SkyAtmosphere,0,0,0)
try:
    cloud=spawn(unreal.VolumetricCloud,0,0,0)
    cloud.get_component_by_class(unreal.VolumetricCloudComponent).set_editor_property('material',unreal.load_asset('/Engine/EngineSky/VolumetricClouds/m_SimpleVolumetricCloud_Inst'))
except Exception as exc: unreal.log_warning('Cloud setup: '+str(exc))
for x,y in [(-40,-13),(-23,-20),(-47,-8),(-92,42)]:
    lamp=spawn(unreal.PointLight,x,y, height(x,y)+2.8)
    component=lamp.get_component_by_class(unreal.PointLightComponent)
    component.set_intensity(30)
    component.set_visibility(False)
    component.set_light_color(unreal.LinearColor(1,.58,.23,1))
fog=spawn(unreal.ExponentialHeightFog,0,0,0)
fog.get_component_by_class(unreal.ExponentialHeightFogComponent).set_editor_property('fog_density',0.012)
spawn(unreal.PlayerStart,-35,-28,height(-35,-28)+2)
camera=spawn(unreal.CameraActor,110,-190,130)
camera.set_actor_rotation(unreal.MathLibrary.find_look_at_rotation(camera.get_actor_location(),vec(-20,0,8)),False)
settings=unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem)
world=settings.get_editor_world()
ws=world.get_world_settings()
mode=unreal.load_class(None,'/Script/HexLandLab.HexTournamentMode')
if mode: ws.set_editor_property('default_game_mode',mode)
unreal.EditorLoadingAndSavingUtils.save_current_level()
unreal.log('TOURNAMENT_ISLAND_COMPLETE '+level+' actors='+str(len(actors.get_all_level_actors())))
