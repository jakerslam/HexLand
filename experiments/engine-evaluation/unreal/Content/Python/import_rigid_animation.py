"""Import prepared rigid-skin FBXs alongside the approved static meshes."""
import json, os
from pathlib import Path
import unreal
root=Path(unreal.Paths.project_dir()).resolve()
registry=json.loads((root/'migration/registry.json').read_text())['assets']
originals={r['id']:r for r in json.loads((root/'migration/import-report.json').read_text())}
selected=set(filter(None,os.environ.get('HEX_IMPORT_IDS','').split(',')))
report_path=root/'migration/rigid-animation-report.json'
result=json.loads(report_path.read_text()) if report_path.exists() else {}
tools=unreal.AssetToolsHelpers.get_asset_tools()
for entry in registry:
    asset=entry['id']
    if entry['kind']!='static' or not entry['animations'] or selected and asset not in selected:continue
    source=root/'generated-fbx/rigid'/(asset.replace('/','__')+'.fbx')
    if not source.exists():raise RuntimeError('Missing prepared FBX '+str(source))
    parts=asset.split('/')[1:]
    name=parts[-1].replace('-','_')
    task=unreal.AssetImportTask()
    task.filename=str(source)
    task.destination_path='/Game/HexLand/AnimatedV2/'+'/'.join(p.replace('-','_') for p in parts[:-1])+'/'+name
    task.destination_name=name
    task.automated=True;task.save=True;task.replace_existing=True
    ui=unreal.FbxImportUI()
    ui.set_editor_property('import_mesh',True)
    ui.set_editor_property('import_as_skeletal',True)
    ui.set_editor_property('import_animations',True)
    ui.set_editor_property('import_materials',False)
    ui.set_editor_property('import_textures',False)
    ui.set_editor_property('mesh_type_to_import',unreal.FBXImportType.FBXIT_SKELETAL_MESH)
    ui.set_editor_property('create_physics_asset',False)
    task.options=ui
    tools.import_asset_tasks([task])
    paths=list(task.imported_object_paths)
    meshes=[unreal.load_asset(p) for p in paths if isinstance(unreal.load_asset(p),unreal.SkeletalMesh)]
    clips=[p for p in paths if isinstance(unreal.load_asset(p),unreal.AnimSequence)]
    if not meshes or not clips:raise RuntimeError('Missing mesh or clip '+str(paths))
    mesh=meshes[0]
    original=unreal.load_asset(originals[asset]['meshes'][0])
    old=original.get_editor_property('static_materials')
    slots=mesh.get_editor_property('materials')
    by_name={str(s.get_editor_property('material_slot_name')):s.get_editor_property('material_interface') for s in old}
    matched=0
    for i,slot in enumerate(slots):
        key=str(slot.get_editor_property('material_slot_name'))
        material=by_name.get(key)
        if material is None and len(slots)==len(old):material=old[i].get_editor_property('material_interface')
        if material:
            slot.set_editor_property('material_interface',material);slots[i]=slot;matched+=1
    mesh.set_editor_property('materials',slots)
    unreal.EditorAssetLibrary.save_loaded_asset(mesh,only_if_is_dirty=False)
    previous=result.get(asset,{}).get('clips',[])
    for stale in previous:
        if stale not in clips and stale.startswith('/Game/HexLand/AnimatedV2/'):
            unreal.EditorAssetLibrary.delete_asset(stale.split('.')[0])
    result[asset]={'mesh':mesh.get_path_name(),'animation':next((p for p in clips if 'Idle' in p),clips[0]),
                   'materialsMatched':matched,'materialSlots':len(slots),'clips':clips}
    report_path.write_text(json.dumps(result,indent=2)+'\n')
    unreal.log('HEX_RIGID_IMPORTED '+asset+' '+str(result[asset]))
