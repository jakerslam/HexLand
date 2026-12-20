"""Prepare an isolated UE 5.9 ALS Refactored study with its upstream sample content."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess

root=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser()
p.add_argument('destination',type=Path)
p.add_argument('--restore-study',action='store_true')
p.add_argument('--build-script',type=Path)
args=p.parse_args()
dest=args.destination.resolve()
if dest.exists() or dest.is_relative_to(root):
    raise SystemExit('Choose a new directory outside the project')
dest.mkdir(parents=True)
for name in ['Source','Config','Content']:
    shutil.copytree(root/name,dest/name)
if args.restore_study:
    shutil.copytree(root/'acquired/als/study',dest/'Content/ALSStudy',dirs_exist_ok=True)
project=json.loads((root/'HexLandLab.uproject').read_text())
project['Plugins'].append({'Name':'ALS','Enabled':True})
(dest/'HexLandLab.uproject').write_text(json.dumps(project,indent=2)+'\n')
plugin=dest/'Plugins/ALS'
plugin.parent.mkdir()
subprocess.run(['git','clone','--no-checkout','https://github.com/Sixze/ALS-Refactored.git',str(plugin)],check=True)
subprocess.run(['git','-C',str(plugin),'checkout','--detach','25201895ab2e65ee775762244fdd64e4a4838626'],check=True)
subprocess.run(['python3',str(root/'acquired/als/patch-ue59.py'),str(plugin)],check=True)
build_file=dest/'Source/HexLandLab/HexLandLab.Build.cs'
build_source=build_file.read_text()
build_source=build_source.replace('PublicDependencyModuleNames.AddRange(new string[] {',
    'PublicDependencyModuleNames.Add("ALS");\n        PublicDefinitions.Add("WITH_HEXLAND_ALS_STUDY=1");\n        PublicDependencyModuleNames.AddRange(new string[] {')
build_file.write_text(build_source)
descriptor=plugin/'ALS.uplugin'
data=json.loads(descriptor.read_text())
data['EngineVersion']='5.9.0'
descriptor.write_text(json.dumps(data,indent=2)+'\n')
if args.build_script:
    subprocess.run([str(args.build_script),'HexLandLabEditor','Mac','Development',
                    '-project='+str(dest/'HexLandLab.uproject'),'-waitmutex'],check=True)
    subprocess.run([str(args.build_script),'HexLandLab','Mac','Development',
                    '-project='+str(dest/'HexLandLab.uproject'),'-waitmutex'],check=True)
print('Prepared',dest)
