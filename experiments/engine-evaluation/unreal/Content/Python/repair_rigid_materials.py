"""Restore imported material interfaces on rigid-skin assets, preserving slot names.

Run as an Unreal Python commandlet after import_rigid_animation.py. Verify in a
second editor process with HEX_MATERIAL_VERIFY=1 before accepting the report.
"""
import json,os
from pathlib import Path
import unreal

root=Path(unreal.Paths.project_dir()).resolve()
originals={r['id']:r for r in json.loads((root/'migration/import-report.json').read_text())}
rigid=json.loads((root/'migration/rigid-animation-report.json').read_text())
verify=os.environ.get('HEX_MATERIAL_VERIFY')=='1'
report={}
default='/Engine/EngineMaterials/WorldGridMaterial'
def name(obj):
    return obj.get_path_name() if obj else ''
def valid(mat):
    return bool(mat) and not name(mat).startswith(default)
for asset,entry in rigid.items():
    mesh=unreal.load_asset(entry['mesh'])
    original=unreal.load_asset(originals[asset]['meshes'][0])
    if not mesh or not original:
        report[asset]={'error':'missing mesh'}
        continue
    source=original.get_editor_property('static_materials')
    by_name={str(s.get_editor_property('material_slot_name')).lower():s.get_editor_property('material_interface') for s in source}
    slots=mesh.get_editor_property('materials')
    changes=0
    missing=[]
    for i,slot in enumerate(slots):
        key=str(slot.get_editor_property('material_slot_name'))
        target=by_name.get(key.lower())
        if not valid(target) and len(source)==len(slots):
            target=source[i].get_editor_property('material_interface')
        current=slot.get_editor_property('material_interface')
        if not valid(target):
            missing.append(key)
            continue
        if name(current)!=name(target):
            if not verify:
                slot.set_editor_property('material_interface',target)
                slots[i]=slot
                changes+=1
            else:missing.append(key)
    if changes:
        mesh.modify()
        mesh.set_editor_property('materials',slots)
        if not unreal.EditorAssetLibrary.save_loaded_asset(mesh,only_if_is_dirty=False):
            raise RuntimeError('Save failed '+entry['mesh'])
    report[asset]={'slots':len(slots),'changed':changes,'unresolved':missing}
out=root/'migration'/('rigid-material-verify.json' if verify else 'rigid-material-repair.json')
out.write_text(json.dumps(report,indent=2)+'\n')
unreal.log('HEX_MATERIAL_REPAIR '+str(sum(r.get('changed',0) for r in report.values()))+' changed slots')
