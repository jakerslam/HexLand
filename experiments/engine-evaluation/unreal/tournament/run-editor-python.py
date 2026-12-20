"""Run a bounded Unreal Editor Python job and require its completion marker."""
import argparse
import base64
import os
from pathlib import Path
import subprocess
import time
import uuid

root=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser()
p.add_argument('script',type=Path)
p.add_argument('--interactive',action='store_true',help='Keep editor ticking for asynchronous jobs')
p.add_argument('--project',type=Path,default=root/'HexLandLab.uproject')
p.add_argument('--marker',required=True)
p.add_argument('--timeout',type=int,default=360)
p.add_argument('--editor',default=os.environ.get('UNREAL_EDITOR',
    '/Users/Shared/Epic Games/UE_5.9/Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor'))
args=p.parse_args()
log=root/'Saved/ExternalJobs'/('job_'+uuid.uuid4().hex+'.log')
log.parent.mkdir(parents=True,exist_ok=True)
encoded=base64.b64encode(str(args.script.resolve()).encode()).decode('ascii') if args.interactive else ''
cmd=[args.editor,str(args.project.resolve()),'-unattended','-nop4','-nosplash','-nosound',
     *(['-ExecCmds=py exec(open(__import__(\'base64\').b64decode(\''+encoded+'\')).read())'] if args.interactive else ['-ExecutePythonScript='+str(args.script.resolve())]),'-abslog='+str(log)]
with log.with_suffix('.stdout').open('w') as stdout:
    proc=subprocess.Popen(cmd,stdout=stdout,stderr=subprocess.STDOUT)
    try:
        deadline=time.monotonic()+args.timeout
        while time.monotonic()<deadline:
            contents=log.read_text(errors='replace') if log.exists() else ''
            tail=contents[-20000:]
            if args.marker in contents:
                print(next(line for line in contents.splitlines() if args.marker in line),flush=True)
                time.sleep(2)
                break
            if 'LogPython: Error: Traceback' in tail:
                raise RuntimeError('Python error, inspect '+str(log)+'\n'+tail[-5000:])
            if proc.poll() is not None:
                raise RuntimeError('Editor exited before marker: '+str(log)+'\n'+tail[-3000:])
            time.sleep(2)
        else:
            raise TimeoutError('Editor job timed out: '+str(log))
    finally:
        if proc.poll() is None:
            proc.terminate()
            try: proc.wait(timeout=20)
            except subprocess.TimeoutExpired:
                proc.kill();proc.wait()
print('Log:',log)
