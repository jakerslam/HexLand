// Run against a local bridge. Exercises the same command endpoint as the native HUD.
import assert from 'node:assert/strict';
const base=process.env.HEX_BRIDGE_URL??'http://127.0.0.1:47933';
async function post(path,body){
 const response=await fetch(base+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
 const data=await response.json();
 if(!response.ok)throw Error(path+': '+JSON.stringify(data));
 return data;
}
for(const mode of ['classic','seafarers','citiesKnights','tradersBarbarians','explorersPirates']){
 const scenario=mode==='explorersPirates'?'landHo':mode==='tradersBarbarians'?'rivers':mode==='seafarers'?'newShores':'standard';
 let s=await post('/session',{mode,scenario,seed:123,radius:3,interactiveSetup:true});
 const id=s.id;
 let count=0,rolled=false,ended=false;
 for(;count<40;count++){
  const command=s.turnCommand??s.targets?.[0]?.command??s.choices?.[0]?.command;
  if(!command)throw Error(mode+' stalled: '+JSON.stringify(s.status));
  if(command.type==='rollDice'||command.type==='rollProduction')rolled=true;
  if(command.type==='endTurn')ended=true;
  s=await post('/command',{id,command});
  if(rolled&&ended)break;
 }
 assert.ok(rolled&&ended,mode+' failed to complete a turn');
 console.log(mode,'completed a turn in',count+1,'human commands');
}
{
 let s=await post('/session',{mode:'explorersPirates',scenario:'landHo',seed:123,radius:3,interactiveSetup:true});
 const id=s.id;
 for(let i=0;i<2;i++)s=await post('/command',{id,command:s.turnCommand});
 let revealed=false;
 for(let i=0;i<10;i++){
  const move=s.choices.find(c=>c.command.type==='move');
  if(!move)break;
  s=await post('/command',{id,command:move.command});
  assert.ok(s.motionPaths?.[0]?.points.length>=2,'ship route presentation');
  if(s.revealedTerrain?.length){
   assert.ok(s.revealedTerrain.every(t=>t.biome!=='fog'),'revealed terrain is public');
   revealed=true;break;
  }
 }
 assert.ok(revealed,'exploration revealed terrain incrementally');
 console.log('expedition movement and terrain reveal verified');
}
