"""Render matched metropolis exports. Set HEX_METROPOLIS_BASELINE to the previous GLB."""
import bpy,os
from pathlib import Path
from mathutils import Vector

root=Path(__file__).resolve().parents[2]
out=root/'docs/visuals/phase2'
out.mkdir(parents=True,exist_ok=True)
track=os.environ.get('HEX_METROPOLIS_TRACK','trade')
if track not in ['trade','politics','science']:raise ValueError('Unknown metropolis track')
baseline=Path(os.environ['HEX_METROPOLIS_BASELINE'])
current=root/('apps/web/public/assets/cities-knights/models/metropolis-'+track+'.glb')
def aim(obj,point):
    obj.rotation_euler=(Vector(point)-obj.location).to_track_quat('-Z','Y').to_euler()
for version,path in [('before',baseline),('after',current)]:
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    bpy.ops.import_scene.gltf(filepath=str(path))
    scene=bpy.context.scene
    scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True
    scene.render.resolution_x=700;scene.render.resolution_y=560;scene.render.resolution_percentage=100
    scene.world.color=(.22,.25,.30)
    target=(0,0,.47)
    bpy.ops.object.camera_add(location=(2.4,-3.6,2.7))
    cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=1.9;aim(cam,target);scene.camera=cam
    for loc,power,size,color in [((1,-3,5),380,4,(1,.83,.63)),((-3,-1,3),180,3,(.65,.79,1)),((1,3,4),240,3,(1,.9,.74))]:
        bpy.ops.object.light_add(type='AREA',location=loc)
        light=bpy.context.object;light.data.energy=power;light.data.shape='DISK';light.data.size=size;light.data.color=color;aim(light,target)
    scene.render.filepath=str(out/(track+'-metropolis-'+version+'.png'))
    bpy.ops.render.render(write_still=True)
