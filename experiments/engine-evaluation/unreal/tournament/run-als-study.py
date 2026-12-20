"""Launch the isolated ALS village, optionally saving a native runtime screenshot."""
import argparse
import os
from pathlib import Path
import subprocess
import time
import uuid

p=argparse.ArgumentParser()
p.add_argument('project',type=Path,help='Prepared ALS study .uproject')
p.add_argument('--movie',type=Path)
p.add_argument('--editor',default=os.environ.get('UNREAL_EDITOR',
    '/Users/Shared/Epic Games/UE_5.9/Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor'))
args=p.parse_args()
project=args.project.resolve()
cmd=[args.editor,str(project),'/Game/ALSStudy/Island_als','-game','-windowed',
     '-ResX='+('960' if args.movie else '1280'),'-ResY='+('540' if args.movie else '800'),'-ForceRes','-nosplash']
if args.movie:
    out=args.movie.resolve()
    if out.exists(): raise SystemExit('Choose a new movie path')
    out.parent.mkdir(parents=True,exist_ok=True)
    label='als_'+uuid.uuid4().hex
    folder=project.parent/'Saved/TournamentCapture'/label
    log=project.parent/'Saved'/(label+'.log')
    log.parent.mkdir(parents=True,exist_ok=True)
    cmd+=['-ResX=960','-ResY=540','-HexAlsStudyCapture='+label,'-abslog='+str(log)]
    with log.with_suffix('.stdout').open('w') as stdout:
        process=subprocess.Popen(cmd,stdout=stdout,stderr=subprocess.STDOUT)
        try:
            deadline=time.monotonic()+240
            while time.monotonic()<deadline:
                if log.exists() and 'ALS_STUDY_MOVIE_COMPLETE' in log.read_text(errors='replace'):
                    time.sleep(3)
                    break
                if process.poll() is not None: raise RuntimeError('Runtime exited; see '+str(log))
                time.sleep(1)
            else: raise TimeoutError('No movie; see '+str(log))
        finally:
            process.terminate()
            try: process.wait(timeout=10)
            except subprocess.TimeoutExpired: process.kill(); process.wait()
    subprocess.run(['swift',str(Path(__file__).with_name('encode-motion.swift')),str(folder),str(out)],check=True)
    print(out)
    raise SystemExit(0)
raise SystemExit(subprocess.call(cmd))
