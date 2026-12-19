"""Capture native runtime views. Start run-bridge.sh first and set UE to UnrealEditor."""
import os
from pathlib import Path
import shutil
import subprocess
import time

lab=Path(__file__).resolve().parent
ue=os.environ.get('UE','/Users/Shared/Epic Games/UE_5.9/Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor')
output=lab.parent/'results/next-world'
output.mkdir(parents=True,exist_ok=True)
for view in ['Strategic','Ground']:
    target=lab/'Saved'/('HexRuntime'+view+'.png')
    previous=target.stat().st_mtime_ns if target.exists() else 0
    args=[ue,str(lab/'HexLandLab.uproject'),'/Engine/Maps/Entry?game=/Script/HexLandLab.HexLandDemoMode',
          '-game','-windowed','-ResX=1280','-ResY=800','-HexLandRuntime','-HexRuntimeCapture','-HexSeed=123','-HexRadius=3','-stdout']
    if view=='Ground':args.append('-HexRuntimeGround')
    with open('/tmp/hex-capture-'+view+'.log','w') as log:
        process=subprocess.Popen(args,stdout=log,stderr=subprocess.STDOUT)
        try:
            for _ in range(120):
                if target.exists() and target.stat().st_mtime_ns>previous:break
                if process.poll() is not None:raise RuntimeError('Unreal exited before capture')
                time.sleep(1)
            else:raise TimeoutError('Capture timed out: '+view)
            time.sleep(2)
            shutil.copy2(target,output/('unreal-'+view+'.png'))
            print(view,'captured',flush=True)
        finally:
            process.terminate()
            try:process.wait(timeout=5)
            except subprocess.TimeoutExpired:process.kill();process.wait()
