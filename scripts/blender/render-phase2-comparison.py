"""Render matched views of exported Phase II assets. Set HEX_BASELINE to old GLBs."""
import bpy, math, os
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[2]
baseline=Path(os.environ.get('HEX_BASELINE','/tmp/hexland-phase2-baseline'))
out=root/'docs/visuals/phase2';out.mkdir(parents=True,exist_ok=True)
assets=[('farmer',root/'apps/web/public/assets/characters/farmer.glb',2.7),
        ('city-walls',root/'apps/web/public/assets/cities-knights/models/city-walls.glb',2.6)]
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
for name,path,scale in assets:
 for version,source in [('before',baseline/(name+'.glb')),('after',path)]:
  bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
  bpy.ops.import_scene.gltf(filepath=str(source))
  scene=bpy.context.scene
  scene.render.engine='CYCLES';scene.cycles.samples=16;scene.cycles.use_denoising=True
  scene.render.resolution_x=scene.render.resolution_y=600;scene.render.resolution_percentage=100
  scene.render.image_settings.file_format='PNG'
  scene.world.color=(.22,.25,.30)
  target=(0,0,.91) if name=='farmer' else (0,0,.32)
  bpy.ops.object.camera_add(location=(3,-4,3.2) if name=='farmer' else (3,-4,3.8))
  cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=scale;aim(cam,target);scene.camera=cam
  for loc,power,size,color in [((1,-3,5),380,4,(1,.83,.63)),((-3,-1,3),180,3,(.65,.79,1)),((1,3,4),240,3,(1,.9,.74))]:
   bpy.ops.object.light_add(type='AREA',location=loc)
   light=bpy.context.object;light.data.energy=power;light.data.shape='DISK';light.data.size=size;light.data.color=color;aim(light,target)
  scene.render.filepath=str(out/(name+'-'+version+'.png'));bpy.ops.render.render(write_still=True)
