"""Use conventional static meshes for the small stylized HexLand assets.

Interchange material instances use plugin-owned parents without Nanite usage.
Disable Nanite on the imported project meshes to retain their original materials.
"""
import json, os
from pathlib import Path
import unreal

content = Path(unreal.Paths.project_content_dir()).resolve()
files = sorted((content / 'HexLand/Migrated').glob('**/StaticMeshes/*.uasset'))
if not files:
    raise RuntimeError('No migrated static meshes found')
limit = int(os.environ.get('HEX_MESH_LIMIT', '0'))
if limit:
    files = files[:limit]
report = {'updated': [], 'alreadyDisabled': [], 'errors': []}
for file in files:
    path = '/Game/' + file.relative_to(content).with_suffix('').as_posix()
    try:
        mesh = unreal.load_asset(path)
        if not isinstance(mesh, unreal.StaticMesh):
            continue
        settings = mesh.get_editor_property('nanite_settings')
        if not settings.get_editor_property('enabled'):
            report['alreadyDisabled'].append(path)
            continue
        settings.set_editor_property('enabled', False)
        mesh.set_editor_property('nanite_settings', settings)
        if not unreal.EditorAssetLibrary.save_loaded_asset(mesh, only_if_is_dirty=False):
            raise RuntimeError('Save failed')
        report['updated'].append(path)
    except Exception as error:
        report['errors'].append({'path': path, 'error': str(error)})
out = Path(unreal.Paths.project_saved_dir()) / 'HexLandMeshRendering.json'
out.write_text(json.dumps(report, indent=2) + '\n')
