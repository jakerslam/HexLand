"""Run repeatable, bounded Blender and Unreal imports on macOS.

Pass --ids to target assets, or omit it to process the entire registry.
The editor writes a checkpoint in Saved after each batch.
"""
import argparse, json, os, subprocess, sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--blender',default='/Applications/Blender.app/Contents/MacOS/Blender')
parser.add_argument('--unreal',default='/Users/Shared/Epic Games/UE_5.9/Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor')
parser.add_argument('--ids',default='')
parser.add_argument('--batch-size',type=int,default=64)
parser.add_argument('--skip-imported',action='store_true',help='Skip IDs already imported in the local checkpoint')
parser.add_argument('--fast',action='store_true',help='Run the importer without rendering')
args=parser.parse_args()
if args.batch_size<1:parser.error('batch-size must be positive')
registry=json.loads((root/'migration/registry.json').read_text())
ids=args.ids.split(',') if args.ids else [a['id'] for a in registry['assets']]
known={a['id'] for a in registry['assets']}
if any(i not in known for i in ids):parser.error('unknown asset ID')
checkpoint=root/'Saved/HexLandMigrationReport.json'
if args.skip_imported:
    baseline=root/'migration/import-report.json'
    if not checkpoint.exists() and baseline.exists():
        checkpoint.parent.mkdir(parents=True,exist_ok=True)
        checkpoint.write_text(baseline.read_text())
    if checkpoint.exists():
        def exists(path):
            package=path.split('.')[0]
            return (root/'Content'/package.removeprefix('/Game/')).with_suffix('.uasset').exists()
        done={r['id'] for r in json.loads(checkpoint.read_text())
              if r['status']=='imported' and r.get('meshes') and all(exists(p) for p in r['meshes'])}
        ids=[i for i in ids if i not in done]
logs=root/'Saved/MigrationLogs'
logs.mkdir(parents=True,exist_ok=True)
for index in range(0,len(ids),args.batch_size):
    batch=ids[index:index+args.batch_size]
    env={**os.environ,'HEX_IMPORT_IDS':','.join(batch)}
    for name,command in [
      ('prepare',[args.blender,'-b','-P',str(root/'migration/prepare_static.py')]),
      ('skeletal',[args.blender,'-b','-P',str(root/'migration/prepare_skeletal.py')]),
      ('import',[args.unreal,str(root/'HexLandLab.uproject'),'-run=pythonscript',
                 '-script='+str(root/'Content/Python/import_library.py'),*(['-nullrhi','-NoSplash','-NoSound','-DisablePlugins=ModelContextProtocol,ToolsetRegistry,EditorToolset,BlueprintToolsets,AutomationTestToolset,PCGToolset,PerfToolset'] if args.fast else ['-AllowCommandletRendering']),
                 '-unattended','-nop4','-stdout'])]:
        with (logs/f'{index:04d}-{name}.log').open('w') as log:
            subprocess.run(command,env=env,stdout=log,stderr=subprocess.STDOUT,check=True)
    print(f'Processed {index+len(batch)}/{len(ids)}',flush=True)

# Interchange enables Nanite on many small meshes. Preserve their imported
# material instances using conventional static mesh rendering on all platforms.
with (logs/'mesh-rendering.log').open('w') as log:
    subprocess.run([args.unreal,str(root/'HexLandLab.uproject'),'-run=pythonscript',
                    '-script='+str(root/'Content/Python/prepare_mesh_rendering.py'),
                    '-nullrhi','-unattended','-nop4','-stdout',
                    '-DisablePlugins=ModelContextProtocol,ToolsetRegistry,EditorToolset,BlueprintToolsets,AutomationTestToolset,PCGToolset,PerfToolset'],
                   stdout=log,stderr=subprocess.STDOUT,check=True)
render_report=json.loads((root/'Saved/HexLandMeshRendering.json').read_text())
if render_report['errors']:
    raise RuntimeError('Static mesh rendering preparation failed. See Saved/HexLandMeshRendering.json')
