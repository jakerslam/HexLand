// Profile the exact fixture used by benchmark-matched-three.mjs.
import {spawn} from 'node:child_process';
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
const before=new Set(files()),start=Date.now();
const proc=spawn(editor,[join(root,'HexLandLab.uproject'),'/Engine/Maps/Entry?game=/Script/HexLandLab.HexLandDemoMode',
 '-game','-windowed','-ResX=1280','-ResY=800','-ForceRes','-nosplash','-NoSound','-HexLandRuntime',
 '-HexProfileFixture','-HexProfileCamera','-HexComparisonView','-HexOrthographic','-csvCaptureFrames=600','-csvCompression=0','-ExecCmds=t.MaxFPS 60',
 '-DisablePlugins=PythonScriptPlugin,EditorScriptingUtilities,ModelContextProtocol,ToolsetRegistry,EditorToolset,BlueprintToolsets,AutomationTestToolset,PCGToolset,PerfToolset'],{stdio:'ignore'});
let exited=false;proc.once('exit',()=>exited=true);proc.once('error',()=>exited=true);
try{
 let report;
 for(let i=0;i<600;i++){
  await new Promise(r=>setTimeout(r,1000));
  const f=files().find(f=>!before.has(f)&&statSync(f).mtimeMs>=start);
  if(f){
   try{
    const {execFileSync}=await import('node:child_process');
    const candidate=JSON.parse(execFileSync('python3',[join(root,'summarize-runtime-profile.py'),f],{encoding:'utf8',stdio:['ignore','pipe','ignore']}));
    if(candidate.capturedFrames>=590){report=candidate;break;}
   }catch{/* CSV still being written. */}
  }
  if(exited)throw Error('Unreal exited before capture');
 }
 if(!report)throw Error('Native profile timed out');
 writeFileSync('experiments/engine-evaluation/results/standard-unreal/native-orthographic-profile.json',
  JSON.stringify({host:{cpu:os.cpus()[0]?.model,arch:os.arch(),memoryBytes:os.totalmem()},seed:state.seed,ruleset:state.rulesetId,
   fixtureSha256:createHash('sha256').update(fixture).digest('hex'),viewport:[1280,800],startupAndCaptureMs:Date.now()-start,
   method:'Native Metal, 60 FPS cap, orthographic comparison camera, last 300 of 600 CSV frames.',...report},null,2)+'\n');
}finally{proc.kill('SIGTERM');}
