// Requires the loopback bridge and a built Unreal editor module.
import {spawn} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
const editor=process.env.HEX_UNREAL_EDITOR??'/Users/Shared/Epic Games/UE_5.9/Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor';
const project=resolve('experiments/engine-evaluation/unreal/HexLandLab.uproject');
const logs=mkdtempSync(join(tmpdir(),'hex-native-matches-'));
const cases=[['classic','standard'],['seafarers','newShores'],['citiesKnights','standard'],
 ['tradersBarbarians','rivers'],['explorersPirates','landHo']];
const results=[];
for(const [mode,scenario] of cases){
 const log=join(logs,mode+'.log');
 const args=[project,'/Engine/Maps/Entry?game=/Script/HexLandLab.HexLandDemoMode','-game','-windowed',
  '-ResX=800','-ResY=600','-HexLandRuntime','-HexMode='+mode,'-HexScenario='+scenario,'-HexSeed=123',
  '-HexRuntimeFullMatchTest','-ExecCmds=t.MaxFPS 120','-AbsLog='+log];
 const exit=await new Promise((resolve,reject)=>{
  const proc=spawn(editor,args,{stdio:'ignore'});
  const timer=setTimeout(()=>proc.kill('SIGTERM'),180000);
  proc.once('error',e=>{clearTimeout(timer);reject(e)});
  proc.once('exit',(code,signal)=>{clearTimeout(timer);resolve({code,signal})});
 });
 const text=readFileSync(log,'utf8');
 const match=text.match(/HEX_RUNTIME_TEST finished: (\d+) commands, terrain builds (\d+), ([^\n]+)/);
 const result={mode,scenario,seed:123,finished:!!match,commands:match?Number(match[1]):null,
  terrainBuilds:match?Number(match[2]):null,finalStatus:match?.[3]?.trim()??null,...exit};
 results.push(result);console.log(JSON.stringify(result));
}
if(process.env.HEX_MATCH_REPORT)writeFileSync(process.env.HEX_MATCH_REPORT,JSON.stringify(results,null,2)+'\n');
if(results.some(r=>!r.finished||r.code!==0||r.terrainBuilds!==1))process.exitCode=1;
console.log('Native logs:',logs);
