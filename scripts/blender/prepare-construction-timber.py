"""Build original miniature timber stack. Run with Blender in background."""
import bpy, math, random
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[2]
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
rng=random.Random(42851)
def material(name,color):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=.95
    return m
bark=[material('Bark '+str(i),c) for i,c in enumerate([(0.23,.105,.043),(.29,.14,.06),(.19,.081,.032)])]
end=material('Cut timber',(.56,.32,.13))
ringmat=material('Growth rings',(.31,.15,.056))
def assign(obj,name,mat):
    obj.name=name;obj.data.materials.append(mat);return obj
def cylinder(name,center,radius,depth,mat,vertices=10):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=radius,depth=depth,location=center,rotation=(0,math.pi/2,0))
    return assign(bpy.context.object,name,mat)
for row in range(3):
    for col in range(3-row):
        y=(col-(2-row)/2)*.32
        z=.16+row*.275
        length=rng.uniform(1.22,1.4);r=rng.uniform(.145,.16)
        cylinder('Barked log', (0,y,z),r,length,bark[(row+col)%3])
        for side in (-1,1):
            cylinder('Cut end', (side*(length/2+.002),y,z),r*.94,.009,end)
            for radius in (.36,.68):
                bpy.ops.mesh.primitive_torus_add(major_radius=r*radius,minor_radius=.005,major_segments=12,minor_segments=4,location=(side*(length/2+.008),y,z),rotation=(0,math.pi/2,0))
                assign(bpy.context.object,'Growth ring',ringmat)
        for k in range(3):
            angle=2*math.pi*k/3+.35
            bpy.ops.mesh.primitive_cube_add(size=1,location=(0,y+math.cos(angle)*r*.94,z+math.sin(angle)*r*.94))
            obj=assign(bpy.context.object,'Bark ridge',bark[(row+col+1)%3]);obj.scale=(length*.79,.012,.012)
# Consolidate by material for inexpensive runtime instancing.
for mat in [*bark,end,ringmat]:
    objects=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.data.materials and o.data.materials[0]==mat]
    if not objects: continue
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects: obj.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    bpy.ops.object.join()
    bpy.context.object.name='Timber stack - '+mat.name
# Model faces +X, ground is Z=0. glTF exporter converts to Y-up.
bpy.context.preferences.filepaths.save_version=0
bpy.ops.object.select_all(action='SELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets/blender/hexland-construction-timber.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'apps/web/public/assets/environment/construction-timber.glb'),export_format='GLB',use_selection=True,export_apply=True)
