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
