import unreal,json
from pathlib import Path
root=Path(unreal.Paths.project_dir())
report=json.loads((root/'migration/import-report.json').read_text())
rigid=json.loads((root/'migration/rigid-animation-report.json').read_text())
paths={r['id']:r['meshes'][0] for r in report if r.get('status')=='imported' and r.get('meshes')}
paths.update({k:r['mesh'] for k,r in rigid.items()})
results={}
for key,path in paths.items():
 m=unreal.load_asset(path)
 if isinstance(m,unreal.StaticMesh):slots=m.get_editor_property('static_materials')
 elif isinstance(m,unreal.SkeletalMesh):slots=m.get_editor_property('materials')
 else:results[key]={'error':'not mesh'};continue
 bad=[]
 for slot in slots:
  mat=slot.get_editor_property('material_interface')
  if not mat or mat.get_path_name().startswith('/Engine/EngineMaterials/WorldGridMaterial'):
   bad.append(str(slot.get_editor_property('material_slot_name')))
 results[key]={'slots':len(slots),'defaultSlots':bad}
(root/'migration/asset-material-scan.json').write_text(json.dumps(results,indent=2)+'\n')
