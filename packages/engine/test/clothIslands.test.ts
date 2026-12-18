import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,commandRejectionReason,syncClothTrade,type GameState,type GameCommand} from '../src/index';
import {CLOTH_MAIN,CLOTH_SMALL} from '../src/clothIslands';

function run(s:GameState,c:GameCommand){const r=dispatch(s,c);assert.ok(r.ok,r.ok?'':r.reason);if(!r.ok)throw Error(r.reason);return r.state;}
test('Cloth for Catan places three settlements in snake then clockwise order',()=>{
 let s=createGame({seed:123,ruleset:'seafarers',seafarersPreset:'cloth',players:[{name:'A',controller:'human'},{name:'B',controller:'ai'},{name:'C',controller:'ai'}]});
 assert.deepEqual(s.setupOrder,[0,1,2,2,1,0,0,1,2]);
 assert.equal(s.expansion!.cloth!.villages.length,8);assert.equal(s.ports.length,9);
 assert.equal(new Set(s.expansion!.cloth!.villages.map(v=>v.nodeId)).size,8);
 assert.ok(s.expansion!.cloth!.villages.every(v=>v.remaining===5&&CLOTH_SMALL.includes(v.tileId)));
 while(s.phase==='setup'){
  const playerId=s.players[s.activePlayerIndex]!.id;
  if(s.pendingSetupSettlementNodeId){
   const node=s.pendingSetupSettlementNodeId;
   const edge=Object.values(s.world.connections).find(e=>[e.fromNodeId,e.toNodeId].includes(node)&&!commandRejectionReason(s,{type:'buildRoad',playerId,connectionId:e.id}));
   assert.ok(edge);s=run(s,{type:'buildRoad',playerId,connectionId:edge.id});
  }else{
   const node=Object.values(s.world.nodes).find(n=>n.adjacentTileIds.some(id=>CLOTH_MAIN.includes(id))&&!commandRejectionReason(s,{type:'buildSettlement',playerId,nodeId:n.id}));
   assert.ok(node);s=run(s,{type:'buildSettlement',playerId,nodeId:node.id});
  }
 }
 for(const p of s.players)assert.equal(Object.values(s.structures).filter(x=>x.ownerId===p.id).length,3);
 assert.equal(s.events.filter(e=>e.type==='StartingResourcesGranted').length,3);
 assert.equal(s.longestRoadOwnerId,undefined);
});
test('cloth villages stop producing after depletion even when the general supply remains',()=>{
 const s=createGame({seed:3,ruleset:'seafarers',seafarersPreset:'cloth'});
 const cloth=s.expansion!.cloth!,v=cloth.villages[0]!;
 v.connectedPlayerIds=['p1','p2'];v.remaining=1;
 const awards=syncClothTrade(s,v.number);
 assert.equal(awards.filter(a=>a.nodeId===v.nodeId).length,2);
 assert.equal(v.remaining,0);assert.equal(cloth.reserve,9);
 const before=structuredClone(cloth);syncClothTrade(s,v.number);
 assert.equal(v.remaining,0);assert.equal(cloth.reserve,before.reserve);
});
test('cloth depletion ends the game after the current turn and breaks ties by cloth',()=>{
 let s=createGame({seed:8,ruleset:'seafarers',seafarersPreset:'cloth'});
 s.phase='playing';s.turnStep='actions';s.activePlayerIndex=0;
 const cloth=s.expansion!.cloth!;for(const v of cloth.villages.slice(0,5))v.remaining=0;
 s.players[0]!.victoryPoints=8;s.players[1]!.victoryPoints=8;cloth.holdings[s.players[1]!.id]=1;
 s=run(s,{type:'endTurn',playerId:s.players[0]!.id});
 assert.equal(s.phase,'finished');assert.equal(s.winnerId,s.players[1]!.id);
});

test('variable mainland preserves tile and number inventories and fixed villages',()=>{
 const fixed=createGame({seed:1,ruleset:'seafarers',seafarersPreset:'cloth'});
 const inventory=(s:GameState)=>CLOTH_MAIN.map(id=>s.world.tiles[id]!.terrainId).sort();
 const numbers=(s:GameState)=>CLOTH_MAIN.map(id=>s.world.tiles[id]!.numberToken).sort((a,b)=>(a??0)-(b??0));
 const layouts=new Set<string>();
 for(let seed=1;seed<=40;seed++){
  const s=createGame({seed,ruleset:'seafarers',seafarersPreset:'cloth',clothSetup:'variable'});
  assert.deepEqual(inventory(s),inventory(fixed));assert.deepEqual(numbers(s),numbers(fixed));
  assert.deepEqual(s.expansion!.cloth!.villages,fixed.expansion!.cloth!.villages);
  assert.deepEqual(s.world,createGame({seed,ruleset:'seafarers',seafarersPreset:'cloth',clothSetup:'variable'}).world);
  const red=CLOTH_MAIN.map(id=>s.world.tiles[id]!).filter(t=>t.numberToken===6||t.numberToken===8);
  for(const a of red)for(const b of red)if(a!==b)assert.ok(Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r))>1);
  layouts.add(inventory(s).join(',')+CLOTH_MAIN.map(id=>s.world.tiles[id]!.terrainId).join(','));
 }
 assert.ok(layouts.size>30);
});

test('variable setup requires a legal initial robber choice and restores it on replay',async()=>{
 const {legalActions,replayCommands}=await import('../src/index');
 const initial=createGame({seed:19,ruleset:'seafarers',seafarersPreset:'cloth',clothSetup:'variable'});
 const choices=legalActions(initial);
 assert.equal(choices.length,2);assert.ok(choices.every(c=>c.type==='chooseClothRobber'));
 const playerId=initial.players[0]!.id,before=structuredClone(initial);
 assert.equal(dispatch(initial,{type:'chooseClothRobber',playerId,tileId:CLOTH_SMALL[0]!}).ok,false);
 assert.equal(dispatch(initial,{type:'buildSettlement',playerId,nodeId:Object.keys(initial.world.nodes)[0]!}).ok,false);
 assert.deepEqual(initial,before);
 const choice=choices[1]!;assert.equal(choice.type,'chooseClothRobber');
 const next=run(initial,choice);
 assert.equal(next.expansion!.clothRobberPending,undefined);
 if(choice.type==='chooseClothRobber')assert.equal(next.robberTileId,choice.tileId);
 assert.deepEqual(replayCommands(initial,next.commandLog).state,next);
 assert.deepEqual(JSON.parse(JSON.stringify(next)),JSON.parse(JSON.stringify(replayCommands(initial,next.commandLog).state)));
});
