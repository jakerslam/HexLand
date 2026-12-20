import {writeFileSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
const base=process.env.HEX_BRIDGE_URL??'http://127.0.0.1:47933';
async function request(path,body){
 const r=await fetch(base+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
 return {ok:r.ok,data:await r.json()};
}
async function post(path,body){const r=await request(path,body);if(!r.ok)throw Error(path+': '+JSON.stringify(r.data));return r.data}
const results=[];
for(const [mode,scenario] of [['classic','standard'],['seafarers','newShores'],['citiesKnights','standard'],['tradersBarbarians','rivers'],['explorersPirates','landHo']]){
 let s=await post('/session',{mode,scenario,seed:123,radius:3,interactiveSetup:true,nativeAutoplay:true});
 const id=s.id;let steps=0;
 for(;steps<500&&!s.tradeInfo;steps++){
  const command=s.suggestedCommand;
  if(!command)throw Error(mode+' missing suggested command '+JSON.stringify(s.status));
  s=await post('/command',{id,command});
 }
 if(!s.tradeInfo)throw Error(mode+' no trade phase');
 const resource=Object.entries(s.status.resources).find(([,n])=>n>0)?.[0];
 if(!resource)throw Error(mode+' no resource at first trade phase');
 const wanted=['wood','brick','sheep','wheat','ore'].find(r=>r!==resource);
 const to=s.tradeInfo.players[0].id;
 const command=s.tradeInfo.mode==='goods'?{type:'offerGoodsTrade',playerId:'p1',toPlayerId:to,give:{[resource]:1},receive:{[wanted]:1}}:
  s.tradeInfo.mode==='expedition'?{type:'offerTrade',playerId:'p1',to,give:{[resource]:1},receive:{[wanted]:1}}:
  {type:'offerTrade',playerId:'p1',toPlayerId:to,give:{[resource]:1},receive:{[wanted]:1}};
 const bad={...command,give:{[resource]:999}};
 const rejected=await request('/command',{id,command:bad});
 if(rejected.ok)throw Error(mode+' invalid offer accepted');
 const snapshot=await post('/snapshot',{id});
 if(!isDeepStrictEqual(snapshot.status,s.status))throw Error(mode+' invalid offer mutated state');
 await post('/command',{id,command});
 const result={mode,scenario,steps,validOffer:true,invalidRejected:true};results.push(result);console.log(JSON.stringify(result));
}
if(process.env.HEX_MATCH_REPORT)writeFileSync(process.env.HEX_MATCH_REPORT,JSON.stringify(results,null,2)+'\n');
