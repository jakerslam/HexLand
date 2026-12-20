"""Prepare an isolated UE 5.9 ALS Refactored study with its upstream sample content."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess

root=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser()
p.add_argument('destination',type=Path)
p.add_argument('--build-script',type=Path)
args=p.parse_args()
dest=args.destination.resolve()
if dest.exists() or dest.is_relative_to(root):
    raise SystemExit('Choose a new directory outside the project')
dest.mkdir(parents=True)
for name in ['Source','Config','Content']:
    shutil.copytree(root/name,dest/name)
project=json.loads((root/'HexLandLab.uproject').read_text())
project['Plugins'].append({'Name':'ALS','Enabled':True})
(dest/'HexLandLab.uproject').write_text(json.dumps(project,indent=2)+'\n')
plugin=dest/'Plugins/ALS'
plugin.parent.mkdir()
subprocess.run(['git','clone','--no-checkout','https://github.com/Sixze/ALS-Refactored.git',str(plugin)],check=True)
subprocess.run(['git','-C',str(plugin),'checkout','--detach','25201895ab2e65ee775762244fdd64e4a4838626'],check=True)
subprocess.run(['python3',str(root/'acquired/als/patch-ue59.py'),str(plugin)],check=True)
descriptor=plugin/'ALS.uplugin'
data=json.loads(descriptor.read_text())
data['EngineVersion']='5.9.0'
descriptor.write_text(json.dumps(data,indent=2)+'\n')
if args.build_script:
    subprocess.run([str(args.build_script),'HexLandLabEditor','Mac','Development',
                    '-project='+str(dest/'HexLandLab.uproject'),'-waitmutex'],check=True)
print('Prepared',dest)
