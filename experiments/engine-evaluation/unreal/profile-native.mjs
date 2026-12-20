// Profile deterministic developed boards on the actual native GPU.
// Start run-bridge.sh and build HexLandLabEditor before running.
import {spawn,execFileSync} from 'node:child_process';
import {existsSync,readdirSync,statSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import os from 'node:os';
const root=resolve('experiments/engine-evaluation/unreal');
const editor=process.env.HEX_UNREAL_EDITOR??'/Users/Shared/Epic Games/UE_5.9/Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor';
const csvDir=process.env.HEX_UNREAL_CSV_DIR??join(os.homedir(),
 'Library/Application Support/Epic/UnrealEngine/5.9/Saved/Profiling/CSV');
const cases=[['classic','standard',40],['seafarers','newShores',80],['citiesKnights','standard',80],
 ['tradersBarbarians','rivers',25],['explorersPirates','landHo',40]];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function csvFiles(){
 return existsSync(csvDir)?readdirSync(csvDir,{recursive:true}).filter(n=>String(n).endsWith('.csv')).map(n=>join(csvDir,String(n))):[];
}
const results=[];
for(const [mode,scenario,steps] of cases){
 const fixture=JSON.parse(execFileSync(process.execPath,[join(root,'prepare-native-profile.mjs'),mode,scenario,String(steps)],{encoding:'utf8'}));
 const before=new Set(csvFiles()),started=Date.now();
 const proc=spawn(editor,[join(root,'HexLandLab.uproject'),'/Engine/Maps/Entry?game=/Script/HexLandLab.HexLandDemoMode',
  '-game','-windowed','-ResX=1280','-ResY=800','-ForceRes','-nosplash','-NoSound',
  '-HexLandRuntime','-HexProfileFixture','-HexProfileCamera','-csvCaptureFrames=900','-csvCompression=0','-ExecCmds=t.MaxFPS 60'],
  {stdio:'ignore'});
 let exited=false;proc.once('exit',()=>{exited=true});proc.once('error',e=>{console.error(e);exited=true});
 let file,priorSize=-1;
 try{
  for(let i=0;i<180;i++){
   await sleep(1000);
   const candidate=csvFiles().find(f=>!before.has(f)&&statSync(f).mtimeMs>=started);
   if(candidate){
    const size=statSync(candidate).size;
    if(size>0&&size===priorSize){
     try{
      const summary=JSON.parse(execFileSync('python3',[join(root,'summarize-runtime-profile.py'),candidate],{encoding:'utf8',stdio:['ignore','pipe','ignore']}));
      if(summary.capturedFrames>=890){file=candidate;break;}
     }catch{/* The profiler is still writing the file. */}
    }
    priorSize=size;
   }
   if(exited)throw Error('Unreal exited before writing the capture: '+mode);
  }
  if(!file)throw Error('CSV capture timed out: '+mode);
  const metrics=JSON.parse(execFileSync('python3',[join(root,'summarize-runtime-profile.py'),file],{encoding:'utf8'}));
  results.push({...fixture,...metrics,startupAndCaptureMs:Date.now()-started});
  console.log(JSON.stringify(results.at(-1)));
 }finally{proc.kill('SIGTERM');}
}
const report={host:{cpu:os.cpus()[0]?.model,arch:os.arch(),memoryBytes:os.totalmem(),platform:os.platform()},
 method:'Native Unreal, 1280x800, 60 fps cap, deterministic developed fixtures, last 300 of 900 CSV frames. Single run per mode; unavailable counters are reported as such.',
 results};
writeFileSync(process.env.HEX_PROFILE_REPORT??'experiments/engine-evaluation/results/standard-unreal/native-developed-profile.json',JSON.stringify(report,null,2)+'\n');
