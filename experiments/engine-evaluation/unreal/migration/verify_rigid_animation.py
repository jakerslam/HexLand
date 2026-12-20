"""Verify that prepared rigid-skin FBXs actually deform their meshes over time."""
import bpy, json, math
from pathlib import Path
root=Path(__file__).resolve().parents[1]
entries=[a for a in json.loads((root/'migration/registry.json').read_text())['assets']
         if a['kind']=='static' and a['animations']]
for entry in entries:
    source=root/'generated-fbx/rigid'/(entry['id'].replace('/','__')+'.fbx')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(source))
    arm=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
    actions=list(bpy.data.actions)
    maximum=0
    for action in actions:
        arm.animation_data.action=action
        start,end=action.frame_range
        def positions(frame):
            bpy.context.scene.frame_set(int(frame))
            deps=bpy.context.evaluated_depsgraph_get()
            out=[]
            for obj in meshes:
                evaluated=obj.evaluated_get(deps)
                mesh=evaluated.to_mesh()
                out.extend(evaluated.matrix_world @ v.co for v in mesh.vertices)
                evaluated.to_mesh_clear()
            return out
        a=positions(start)
        for fraction in (.25,.5,.75):
            b=positions(start+(end-start)*fraction)
            maximum=max(maximum,max(((x-y).length for x,y in zip(a,b)),default=0))
    if not math.isfinite(maximum) or maximum<1e-5:
        raise RuntimeError('No animated vertex motion: '+entry['id'])
    print('HEX_RIGID_VERIFIED',entry['id'],len(actions),round(maximum,5),flush=True)
