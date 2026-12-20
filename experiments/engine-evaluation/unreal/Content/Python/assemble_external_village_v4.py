"""Assemble an isolated village from acquired assets in a duplicate island."""
import math
import random
from pathlib import Path
import unreal

root=Path(unreal.Paths.project_dir()).resolve()
assets=unreal.EditorAssetLibrary
tools=unreal.AssetToolsHelpers.get_asset_tools()
veg='/Game/HexLand/Acquired/VegetationTournament'
for file in sorted((root/'acquired/vegetation-tournament').glob('*.glb')):
    dest=veg+'/'+file.stem
    if assets.does_asset_exist(dest):
        continue
    task=unreal.AssetImportTask()
    task.filename=str(file);task.destination_path=veg;task.destination_name=file.stem
    task.automated=True;task.replace_existing=True;task.save=True
    tools.import_asset_tasks([task])
    assert task.imported_object_paths, 'Import failed '+file.name
    unreal.log('HEX_TOURNAMENT_IMPORT '+file.stem+' '+str(task.imported_object_paths))

def mesh_in(folder):
    meshes=[]
    for path in assets.list_assets(folder,recursive=True,include_folder=False):
        obj=unreal.load_asset(path)
        if isinstance(obj,unreal.StaticMesh): meshes.append(obj)
    assert meshes, 'No mesh in '+folder
    return sorted(meshes,key=lambda m:m.get_name())[0]

res='/Game/HexLand/Acquired/Residential'
def house(name): return mesh_in(res+'/'+name)
meshes={name:house(name) for name in [
    'Wall_Plaster_Straight','Wall_Plaster_Door_Round','Wall_Plaster_Window_Wide_Round',
    'Wall_Plaster_WoodGrid','Roof_RoundTiles_4x4','Roof_RoundTiles_4x6',
    'Floor_Brick','Prop_Chimney','Corner_Exterior_Wood','Door_2_Round','Window_Wide_Round1']}
trees=[unreal.load_asset('/Game/HexLand/AcquiredVegetation/pine_sapling_small/pine_sapling_small/StaticMeshes/pine_sapling_small_'+n) for n in ['a','b','c']]
assert all(trees)
under=[]
# Imported Kenney models use an external palette.
palette=unreal.load_asset('/Game/HexLand/AcquiredArchitecture/Castle/M_KenneyPalette')
assert palette
for m in under:
    for i in range(len(m.get_editor_property('static_materials'))):m.set_material(i,palette)
    assets.save_loaded_asset(m)

source='/Game/Tournament/Island_external_showcase'
dest='/Game/Tournament/Island_external_village_v4'
if not assets.does_asset_exist(dest):
    world=assets.duplicate_asset(source,dest)
    assert world and assets.save_loaded_asset(world), 'Could not save duplicate'
levels=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
assert levels.load_level(dest)
for a in list(actors.get_all_level_actors()):
    if a.get_actor_label().startswith(('Acquired castle ','External village ')):
        actors.destroy_actor(a)
    elif isinstance(a,unreal.StaticMeshActor):
        mesh=a.static_mesh_component.get_editor_property('static_mesh')
        if mesh:
            name=mesh.get_name().lower()
            loc=a.get_actor_location()
            # Remove the former civic center and surrounding imported houses only.
            if ((name.startswith(('building_', 'hexland_city', 'hexland_town_hall'))
                 and ((loc.x/100+105)**2+(loc.y/100-45)**2)<20**2)):
                actors.destroy_actor(a)

def height(x,y):
    coast=145+22*math.sin(y/44)+8*math.sin(y/17)
    shore=max(-1,min(1,min((coast-x)/20,(x+220+12*math.sin(y/32))/24,(175-abs(y))/24)))
    mountain=48*math.exp(-((x+143)/48)**2-((y-90)/54)**2)*(1+0.13*math.sin(x/8+y/13)*math.cos(y/10)+0.05*math.sin(x/3-y/5))
    hills=3*math.sin(x/25)*math.cos(y/29)+1.4*math.sin(x/13+y/19)
    river=abs(x-(25-1.1252677*y-.00365459*y*y))
    channel=max(0,1-river/9) if -165<y<110 else 0
    return -4+(8+hills+mountain)*max(0,shore)-7*channel if shore>0 else -4+shore*8

def place(mesh,x,y,bottom,scale,yaw,label):
    # Align the transformed bounds center and bottom to the requested location.
    b=mesh.get_bounds();o=b.origin;e=b.box_extent
    sx,sy,sz=scale
    theta=math.radians(yaw);c=math.cos(theta);s=math.sin(theta)
    ox=o.x*sx;oy=o.y*sy
    loc=unreal.Vector(x*100-(c*ox-s*oy),y*100-(s*ox+c*oy),bottom*100-(o.z-e.z)*sz)
    a=actors.spawn_actor_from_class(unreal.StaticMeshActor,loc,unreal.Rotator(pitch=0,yaw=yaw,roll=0))
    a.static_mesh_component.set_static_mesh(mesh)
    a.set_actor_scale3d(unreal.Vector(sx,sy,sz))
    a.set_actor_label('External village '+label)
    return a

def uniform(mesh,x,y,z,size,yaw,label,axis='z'):
    e=mesh.get_bounds().box_extent
    extent=2*(e.z if axis=='z' else max(e.x,e.y))
    scale=size*100/max(extent,1)
    return place(mesh,x,y,z,(scale,scale,scale),yaw,label)

# Build using the source kit's modules, with foundations following the local slope.
for index,(x,y) in enumerate([(-111,40),(-104,40),(-96,40),(-113,49),(-105,49),(-97,49)]):
    z=height(x,y)
    floor=unreal.load_asset('/Engine/BasicShapes/Cube');e=floor.get_bounds().box_extent
    foundation=place(floor,x,y,z-7,(5.7*100/max(2*e.x,1),5.7*100/max(2*e.y,1),740/max(2*e.z,1)),0,'foundation '+str(index))
    foundation.static_mesh_component.set_material(0,unreal.load_asset('/Game/HexLand/AcquiredMaterials/M_PolyWall'))
    base=z+.4
    wall=meshes['Wall_Plaster_Straight'];e=wall.get_bounds().box_extent
    k=250/max(2*e.x,1)
    wall_h=2*e.z*k/100
    for dx in (-1.25,1.25):
        front=meshes['Wall_Plaster_Door_Round'] if dx<0 else meshes['Wall_Plaster_Window_Wide_Round']
        place(front,x+dx,y-2.5,base,(k,k,k),0,'front '+str(index))
        place(wall,x+dx,y+2.5,base,(k,k,k),180,'rear '+str(index))
    for dy in (-1.25,1.25):
        for side in (-1,1):
            sidewall=meshes['Wall_Plaster_Window_Wide_Round'] if side==1 else meshes['Wall_Plaster_WoodGrid']
            place(sidewall,x+side*2.5,y+dy,base,(k,k,k),90,'side '+str(index))
    uniform(meshes['Door_2_Round'],x-1.25,y-2.56,base+.02,wall_h*.82,0,'door '+str(index))
    uniform(meshes['Window_Wide_Round1'],x+2.56,y+1.25,base+wall_h*.3,wall_h*.45,90,'window '+str(index))
    roof=meshes['Roof_RoundTiles_4x4' if index%2==0 else 'Roof_RoundTiles_4x6']
    uniform(roof,x,y,base+wall_h,5.9,index%2*90,'roof '+str(index),axis='xy')
    uniform(meshes['Prop_Chimney'],x+1.1,y+.6,base+wall_h+1.0,1.5,0,'chimney '+str(index))

rng=random.Random(411)
def distance(x,y,a,b):
    dx=b[0]-a[0];dy=b[1]-a[1]
    t=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)))
    return math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)
for cx,cy in [(-75,16),(-83,31),(-119,43),(-91,52),(-109,58)]:
    for j in range(6):
        x=rng.gauss(cx,3);y=rng.gauss(cy,3)
        if distance(x,y,(-105,45),(-35,-12))<4:continue
        if -118<x<-91 and 35<y<55:continue
        m=rng.choice(trees)
        uniform(m,x,y,height(x,y)-.18,rng.uniform(4.5,7.5),rng.uniform(0,360),'tree')
ferns=[unreal.load_asset('/Game/HexLand/AcquiredVegetation/fern_02/fern_02/StaticMeshes/fern_02_'+n) for n in ['a','b','c']]
assert all(ferns)
for j in range(65):
    x=rng.uniform(-97,-65);y=rng.uniform(12,37)
    if distance(x,y,(-105,45),(-35,-12))<2.7:continue
    m=rng.choice(ferns)
    uniform(m,x,y,height(x,y)-.06,rng.uniform(.5,1.0),rng.uniform(0,360),'understory',axis='xy')
unreal.EditorLoadingAndSavingUtils.save_current_level()
unreal.log('HEX_EXTERNAL_VILLAGE_V4_COMPLETE')
