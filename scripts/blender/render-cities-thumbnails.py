"""Render consistent original Cities & Knights illustrations from the editable master."""
import bpy, math, os
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[2]
source=root/'assets/blender/cities-knights/architecture-master.blend'
inspection=os.environ.get('HEX_CK_INSPECTION')=='1'
out=root/('docs/visuals/cities-knights/inspection' if inspection else 'apps/web/public/assets/cities-knights/thumbnails')
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(source))
scene=bpy.context.scene
for c in bpy.data.collections:
    c.hide_viewport=False;c.hide_render=False
names=[f'{track}-{level}' for track in ('trade','politics','science') for level in range(1,6)]
if inspection:names+=['city-walls','metropolis-trade','metropolis-politics','metropolis-science','wall-gate','wall-corner']
selected={name for name in os.environ.get('HEX_CK_THUMBNAILS','').split(',') if name}
if selected:names=[name for name in names if name in selected]
# Link only the active collection into a clean scene for each illustration.
studio=bpy.data.scenes.new('Illustration studio')
bpy.context.window.scene=studio
studio.render.engine='CYCLES'
studio.cycles.samples=32 if inspection else 12
studio.cycles.use_denoising=True
studio.render.resolution_x=768 if inspection else 320;studio.render.resolution_y=768 if inspection else 320;studio.render.resolution_percentage=100
studio.render.film_transparent=True
studio.render.image_settings.file_format='PNG'
studio.view_settings.view_transform='AgX'
world=bpy.data.worlds.new('Soft ambient');world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.55,.66,.8,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.32
studio.world=world
def add(name,data,loc):
    o=bpy.data.objects.new(name,data);studio.collection.objects.link(o);o.location=loc;return o
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
cam=add('Camera',bpy.data.cameras.new('Orthographic'),(3,-4,3.4));cam.data.type='ORTHO';cam.data.ortho_scale=3.15
aim(cam,(0,0,.45));studio.camera=cam
for loc,energy,size,color in [((1,-3,5),130,4,(1,.83,.61)),((-3,-1,3),70,3,(.65,.79,1)),((1,3,4),110,3,(1,.9,.74))]:
    l=bpy.data.lights.new('Softbox','AREA');l.energy=energy;l.shape='DISK';l.size=size;l.color=color
    aim(add('Softbox',l,loc),(0,0,.3))
for name in names:
    cam.data.ortho_scale=(1.7 if name.startswith('metropolis-') else 2.0 if name=='city-walls' else 3.15) if inspection else 3.15
    c=bpy.data.collections[name]
    studio.collection.children.link(c)
    studio.render.filepath=str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True)
    studio.collection.children.unlink(c)
