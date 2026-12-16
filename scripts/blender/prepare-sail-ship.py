import bpy, json, os
from mathutils import Vector
from pathlib import Path
root=str(Path(__file__).resolve().parents[2])
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=root+'/apps/web/public/assets/ships/quaternius-sail-ship.glb')
hull=bpy.data.objects.get('BigShip')
pts=[hull.matrix_world@Vector(c) for c in hull.bound_box]
lo=[min(p[i] for p in pts) for i in range(3)];hi=[max(p[i] for p in pts) for i in range(3)]
cx=(lo[0]+hi[0])/2;cy=(lo[1]+hi[1])/2;z=lo[2]+(hi[2]-lo[2])*.14
markers={'Bow':(cx,lo[1],z),'Stern':(cx,hi[1],z),'Waterline':(cx,cy,z),'Port':(lo[0],cy,z),'Starboard':(hi[0],cy,z),'SailPivot':(cx,cy,hi[2]*.65),'CenterOfMass':(cx,cy,z),'WakeOrigin':(cx,hi[1],z),'RudderPivot':(cx,hi[1],z)}
for name,loc in markers.items():
 obj=bpy.data.objects.new('HexLand_'+name,None);bpy.context.collection.objects.link(obj);obj.location=loc;obj.empty_display_size=.08
bpy.context.scene['hexland_asset_source']='Quaternius Ships Pack, Sail Ship, CC0 1.0'
bpy.context.scene['hexland_forward_axis']='Blender -Y'
bpy.context.scene['hexland_hull_bounds']=json.dumps([lo,hi])
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=root+'/assets/blender/hexland-sail-ship.blend')
bpy.ops.export_scene.gltf(filepath=root+'/apps/web/public/assets/ships/hexland-sail-ship.glb',export_format='GLB',export_extras=True)
print('HEX_SHIP',json.dumps({'bounds':[lo,hi],'markers':markers}))
