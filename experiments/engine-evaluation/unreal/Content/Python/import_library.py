"""Import individual GLBs through Unreal's native Interchange importer.

HEX_IMPORT_LIMIT and HEX_IMPORT_IDS optionally restrict a run. Reports are local
and can be copied into version control after visual review.
"""
import json, os
from pathlib import Path
import unreal
root=Path(unreal.Paths.project_dir()).resolve()
registry=json.loads((root/'migration/registry.json').read_text())
repo=root.parents[2]
public=repo/'apps/web/public'
selected=set(filter(None,os.environ.get('HEX_IMPORT_IDS','').split(',')))
limit=int(os.environ.get('HEX_IMPORT_LIMIT','0'))
report=[]
tools=unreal.AssetToolsHelpers.get_asset_tools()
for entry in registry['assets']:
    if selected and entry['id'] not in selected: continue
    if limit and len(report)>=limit: break
    dest=entry['destination']
    task=unreal.AssetImportTask()
    prepared=root/'generated-fbx/migration'/(entry['id'].replace('/','__')+'.glb')
    skeletal=root/'generated-fbx/migration'/(entry['id'].replace('/','__')+'.fbx')
    task.filename=str(skeletal if skeletal.exists() else prepared if prepared.exists() else public/entry['source'])
    if skeletal.exists():
        ui=unreal.FbxImportUI()
        ui.set_editor_property('import_mesh',True)
        ui.set_editor_property('import_as_skeletal',True)
        ui.set_editor_property('import_animations',True)
        ui.set_editor_property('mesh_type_to_import',unreal.FBXImportType.FBXIT_SKELETAL_MESH)
        task.options=ui
    task.destination_path=dest.rsplit('/',1)[0]
    task.destination_name=dest.rsplit('/',1)[1]
    task.automated=True
    task.save=True
    task.replace_existing=True
    try:
        tools.import_asset_tasks([task])
        paths=list(task.imported_object_paths)
        meshes=[p for p in paths if isinstance(unreal.load_asset(p), (unreal.StaticMesh,unreal.SkeletalMesh))]
        animations=[p for p in paths if isinstance(unreal.load_asset(p),unreal.AnimSequence)]
        report.append(dict(id=entry['id'],status='imported' if meshes else 'failed',
                           objects=paths,meshes=meshes,animations=animations,prepared=prepared.exists(),skeletal=skeletal.exists()))
    except Exception as exc:
        report.append(dict(id=entry['id'],status='failed',error=str(exc)))
out=root/'Saved/HexLandMigrationReport.json'
out.parent.mkdir(parents=True,exist_ok=True)
previous={r['id']:r for r in json.loads(out.read_text())} if out.exists() else {}
previous.update({r['id']:r for r in report})
out.write_text(json.dumps(list(previous.values()),indent=2)+'\n')
unreal.log(f'HexLand migration: {sum(r["status"]=="imported" for r in report)}/{len(report)} imported. {out}')
