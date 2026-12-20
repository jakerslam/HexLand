"""Create an isolated, opt-in PCGEx project. Requires git and a source-build capable UE 5.9."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess

root=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser()
p.add_argument('destination',type=Path,help='New directory outside the repository')
p.add_argument('--restore-study',action='store_true',help='Restore the saved PCGEx graph and region')
p.add_argument('--build-script',type=Path,help='Optional UE Engine/Build/BatchFiles/Mac/Build.sh')
args=p.parse_args()
dest=args.destination.resolve()
if dest.exists() or dest.is_relative_to(root):
    raise SystemExit('Choose a new directory outside the project')
dest.mkdir(parents=True)
for name in ['Source','Config','Content']:
    shutil.copytree(root/name,dest/name)
if args.restore_study:
    shutil.copytree(root/'acquired/pcgex/study',dest/'Content/PCGExStudy',dirs_exist_ok=True)
project=json.loads((root/'HexLandLab.uproject').read_text())
project['Plugins']=[x for x in project['Plugins'] if x['Name']!='PCGExtendedToolkit']
project['Plugins'].append({'Name':'PCGExtendedToolkit','Enabled':True})
(dest/'HexLandLab.uproject').write_text(json.dumps(project,indent=2)+'\n')
plugin=dest/'Plugins/PCGExtendedToolkit'
plugin.parent.mkdir()
subprocess.run(['git','clone','--filter=blob:none','--no-checkout',
                'https://github.com/PCGEx/PCGExtendedToolkit.git',str(plugin)],check=True)
subprocess.run(['git','-C',str(plugin),'checkout','--detach',
                'd1ea97400187384098570d4c291f8458bc1ef965'],check=True)
if args.build_script:
    subprocess.run([str(args.build_script),'HexLandLabEditor','Mac','Development',
                    '-project='+str(dest/'HexLandLab.uproject'),'-waitmutex'],check=True)
print('Prepared',dest)
