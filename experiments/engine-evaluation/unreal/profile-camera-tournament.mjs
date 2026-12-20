// Alternate projection order on the same saved fixture and native Metal viewport.
import {spawn,execFileSync} from 'node:child_process';
import {existsSync,readdirSync,statSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import os from 'node:os';
const root=resolve('experiments/engine-evaluation/unreal');
const fixture=readFileSync(join(root,'Saved/HexLandSessions/profile-fixture.json'));
const state=JSON.parse(fixture).map.state;
const editor=process.env.HEX_UNREAL_EDITOR??'/Users/Shared/Epic Games/UE_5.9/Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor';
const dir=process.env.HEX_UNREAL_CSV_DIR??join(os.homedir(),'Library/Application Support/Epic/UnrealEngine/5.9/Saved/Profiling/CSV');
const files=()=>existsSync(dir)?readdirSync(dir,{recursive:true}).filter(n=>String(n).endsWith('.csv')).map(n=>join(dir,String(n))):[];
const trials=Number(process.env.HEX_PROFILE_TRIALS??3);
if(!Number.isInteger(trials)||trials<1||trials>10)throw Error('Invalid trial count');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const skyStudy=process.env.HEX_PROFILE_SKY_STUDY==='1';
const lightingStudy=process.env.HEX_PROFILE_LIGHTING_STUDY==='1';
const variants=lightingStudy?['lumen','strategic']:skyStudy?['live','cached']:['perspective','orthographic'];
const results=[];
for(let trial=0;trial<trials;trial++)for(const projection of (trial%2?[...variants].reverse():variants)){
 const before=new Set(files()),started=Date.now();
 const args=[join(root,'HexLandLab.uproject'),'/Engine/Maps/Entry?game=/Script/HexLandLab.HexLandDemoMode',
  '-game','-windowed','-ResX=1280','-ResY=800','-ForceRes','-nosplash','-NoSound','-HexLandRuntime',
  '-HexProfileFixture','-HexProfileCamera','-HexComparisonView','-csvCaptureFrames=600','-csvCompression=0',
  '-ExecCmds=t.MaxFPS 60',
  '-DisablePlugins=PythonScriptPlugin,EditorScriptingUtilities,ModelContextProtocol,ToolsetRegistry,EditorToolset,BlueprintToolsets,AutomationTestToolset,PCGToolset,PerfToolset'];
 if(projection==='orthographic')args.push('-HexOrthographic');
 if(projection==='strategic')args.push('-HexStrategicLighting');
 if(process.env.HEX_PROFILE_COASTAL_WATER==='1')args.push('-HexCoastalWater');
 if(projection==='cached'||process.env.HEX_PROFILE_CACHED_SKY==='1')args.push('-HexCachedSky');
 const proc=spawn(editor,args,{stdio:'ignore'});
 let exited=false;proc.once('exit',()=>exited=true);proc.once('error',()=>exited=true);
 let report;
 try{
  for(let i=0;i<600;i++){
   await sleep(1000);
   const file=files().find(f=>!before.has(f)&&statSync(f).mtimeMs>=started);
   if(file)try{
    const candidate=JSON.parse(execFileSync('python3',[join(root,'summarize-runtime-profile.py'),file],{encoding:'utf8',stdio:['ignore','pipe','ignore']}));
    if(candidate.capturedFrames>=590){report=candidate;break;}
   }catch{/* CSV is still being written */}
   if(exited)throw Error('Unreal exited before capture');
  }
  if(!report)throw Error('Profile timed out');
  results.push({trial:trial+1,projection,elapsedMs:Date.now()-started,...report});
  console.log(JSON.stringify(results.at(-1)));
 }finally{proc.kill('SIGTERM');await sleep(2000);}
}
const aggregate=Object.fromEntries(variants.map(p=>{
 const frames=results.filter(r=>r.projection===p).map(r=>r.FrameTime.mean).sort((a,b)=>a-b);
 return [p,{trialMeanMs:frames.reduce((a,b)=>a+b,0)/frames.length,minMs:frames[0],maxMs:frames.at(-1)}];
}));
writeFileSync(process.env.HEX_PROFILE_REPORT??'experiments/engine-evaluation/results/standard-unreal/native-camera-tournament.json',
 JSON.stringify({host:{cpu:os.cpus()[0]?.model,arch:os.arch(),memoryBytes:os.totalmem()},seed:state.seed,
 fixtureSha256:createHash('sha256').update(fixture).digest('hex'),viewport:[1280,800],fpsCap:60,
 coastalWater:process.env.HEX_PROFILE_COASTAL_WATER==='1',
 cachedSky:process.env.HEX_PROFILE_CACHED_SKY==='1',
 method:'Native editor Metal, alternating camera order, last 300 of 600 CSV frames. Comparison framing is approximate. Percentiles are per trial.',
 results,aggregate},null,2)+'\n');
