// Exercise full matches over the native bridge and check whether each policy
// command is also exposed by the ordinary native UI.
import {isDeepStrictEqual} from 'node:util';
import {writeFileSync} from 'node:fs';
const base=process.env.HEX_BRIDGE_URL??'http://127.0.0.1:47933';
const clean=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
async function post(path,body){
 const r=await fetch(base+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
 const data=await r.json();
 if(!r.ok)throw Error(path+': '+JSON.stringify(data));
 return data;
}
const results=[];
for(const [mode,scenario] of [['classic','standard'],['seafarers','newShores'],['citiesKnights','standard'],
 ['tradersBarbarians','rivers'],['explorersPirates','landHo']]){
 let s=await post('/session',{mode,scenario,seed:123,radius:3,interactiveSetup:true,nativeAutoplay:true});
 const id=s.id,missing=new Map();let steps=0;
 for(;steps<5000&&s.status?.phase!=='finished';steps++){
  const command=clean(s.suggestedCommand);
  if(!command)break;
  const offered=[s.turnCommand,...(s.targets??[]).map(x=>x.command),...(s.choices??[]).map(x=>x.command)];
  if(!offered.some(c=>isDeepStrictEqual(clean(c),command))){
   const entry=missing.get(command.type)??{count:0,example:command};entry.count++;missing.set(command.type,entry);
  }
  s=await post('/command',{id,command});
 }
 const result={mode,scenario,seed:123,steps,finished:s.status?.phase==='finished',unexposed:Object.fromEntries(missing)};
 results.push(result);console.log(JSON.stringify(result));
}
if(process.env.HEX_MATCH_REPORT)writeFileSync(process.env.HEX_MATCH_REPORT,JSON.stringify(results,null,2)+'\n');
if(results.some(r=>!r.finished))process.exitCode=1;
