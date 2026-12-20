"""Bake rigid glTF node animation into a skinned FBX for Unreal.

Each rigid mesh is weighted to its nearest animated ancestor. Source meshes
remain rigid, and parent motion is baked into world-space bone poses.
Run with Blender and HEX_IMPORT_IDS to select registry entries.
"""
import bpy, json, os, re
from pathlib import Path
from mathutils import Matrix, Vector, Quaternion

root=Path(__file__).resolve().parents[1]
repo=root.parents[2]
out=root/'generated-fbx/rigid'
out.mkdir(parents=True,exist_ok=True)
selected=set(filter(None,os.environ.get('HEX_IMPORT_IDS','').split(',')))

def clip_name(name):
    if name.startswith('Rowing oar.'):return 'Rowing'
    if name in ('Arm_Left','Arm_Right','Leg_Left','Leg_Right'):return 'Walk'
    return re.sub(r'\.\d{3}$','',name)

for entry in json.loads((root/'migration/registry.json').read_text())['assets']:
    if entry['kind']!='static' or not entry['animations'] or selected and entry['id'] not in selected:
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(repo/'apps/web/public'/entry['source']))
    scene=bpy.context.scene
    originals=list(scene.objects)
    original_actions=list(bpy.data.actions)
    animated=[o for o in originals if o.animation_data and len(o.animation_data.nla_tracks)]
    if not animated:
        print('HEX_RIGID_NO_TRACKS',entry['id']);continue
    clips=sorted({clip_name(t.name) for o in animated for t in o.animation_data.nla_tracks})
    for o in originals:
        if o.animation_data:
            o.animation_data.action=None
            for t in o.animation_data.nla_tracks:t.mute=True
    scene.frame_set(0)
    rest={o.name:o.matrix_world.copy() for o in animated}
    arm_data=bpy.data.armatures.new('HexRigidRig')
    arm=bpy.data.objects.new('HexRigidRig',arm_data)
    scene.collection.objects.link(arm)
    bpy.ops.object.select_all(action='DESELECT')
    arm.select_set(True);bpy.context.view_layer.objects.active=arm
    bpy.ops.object.mode_set(mode='EDIT')
    bone=arm_data.edit_bones.new('Root');bone.head=(0,0,0);bone.tail=(0,0,.1)
    bone_for={}
    for i,o in enumerate(animated):
        name='Part_%03d'%i
        b=arm_data.edit_bones.new(name)
        b.head=rest[o.name].translation;b.tail=b.head+Vector((0,0,.1))
        b.parent=bone;bone_for[o.name]=name
    bpy.ops.object.mode_set(mode='OBJECT')
    copies=[]
    for o in originals:
        if o.type!='MESH':continue
        ancestor=o
        while ancestor and ancestor.name not in bone_for:ancestor=ancestor.parent
        group_name=bone_for[ancestor.name] if ancestor else 'Root'
        mesh=o.data.copy();mesh.transform(o.matrix_world)
        copy=bpy.data.objects.new('Part',mesh);scene.collection.objects.link(copy)
        group=copy.vertex_groups.new(name=group_name)
        group.add(list(range(len(mesh.vertices))),1,'REPLACE')
        copies.append(copy)
    if not copies:raise RuntimeError('No meshes '+entry['id'])
    bpy.ops.object.select_all(action='DESELECT')
    for o in copies:o.select_set(True)
    bpy.context.view_layer.objects.active=copies[0]
    if len(copies)>1:bpy.ops.object.join()
    mesh=bpy.context.view_layer.objects.active
    mesh.name=entry['destination'].split('/')[-1]
    mesh.parent=arm
    modifier=mesh.modifiers.new('Rigid skin','ARMATURE');modifier.object=arm
    arm.animation_data_create()
    baked=[]
    for clip in clips:
        tracks=[t for o in animated for t in o.animation_data.nla_tracks if clip_name(t.name)==clip]
        start=min(t.strips[0].frame_start for t in tracks)
        end=max(t.strips[0].frame_end for t in tracks)
        for o in animated:
            for t in o.animation_data.nla_tracks:t.mute=clip_name(t.name)!=clip
        action=bpy.data.actions.new('HEX_'+clip)
        arm.animation_data.action=action
        previous={}
        frames=list(range(int(start),int(end)+1,4))
        if frames[-1]!=int(end):frames.append(int(end))
        for frame in frames:
            scene.frame_set(frame)
            for o in animated:
                pose=arm.pose.bones[bone_for[o.name]]
                delta=o.matrix_world @ rest[o.name].inverted_safe()
                pose.matrix=delta @ arm_data.bones[pose.name].matrix_local
                pose.rotation_mode='QUATERNION'
                q=pose.rotation_quaternion.copy()
                if pose.name in previous:q.make_compatible(previous[pose.name])
                pose.rotation_quaternion=q;previous[pose.name]=q.copy()
                f=frame-int(start)+1
                pose.keyframe_insert(data_path='location',frame=f)
                pose.keyframe_insert(data_path='rotation_quaternion',frame=f)
                pose.keyframe_insert(data_path='scale',frame=f)
        baked.append(action)
    for action in original_actions:
        if action.name in bpy.data.actions:bpy.data.actions.remove(action)
    arm.animation_data.action=baked[0]
    scene.frame_set(1)
    bpy.ops.object.select_all(action='DESELECT')
    arm.select_set(True);mesh.select_set(True);bpy.context.view_layer.objects.active=arm
    target=out/(entry['id'].replace('/','__')+'.fbx')
    bpy.ops.export_scene.fbx(filepath=str(target),use_selection=True,add_leaf_bones=False,
        bake_anim=True,bake_anim_use_all_actions=True,bake_anim_use_nla_strips=False,
        axis_forward='-Y',axis_up='Z')
    print('HEX_RIGID_PREPARED',entry['id'],target,clips,flush=True)
