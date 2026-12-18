import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,commandRejectionReason,drawFish,fishSpendSelection,type GameState,type GameCommand} from '../src/index';
function run(s:GameState,c:GameCommand){const r=dispatch(s,c);assert.ok(r.ok,r.ok?'':r.reason);return r.state;}
function setup(){
 let s=createGame({seed:77,ruleset:'tradersBarbarians',tradersScenario:'fishing'});
 while(s.phase==='setup'){
  const playerId=s.players[s.activePlayerIndex]!.id;
  const c=s.pendingSetupSettlementNodeId
   ?Object.keys(s.world.connections).map(connectionId=>({type:'buildRoad' as const,playerId,connectionId})).find(c=>!commandRejectionReason(s,c))
   :Object.keys(s.world.nodes).map(nodeId=>({type:'buildSettlement' as const,playerId,nodeId})).find(c=>!commandRejectionReason(s,c));
  assert.ok(c);s=run(s,c);
 }
 return s;
}
test('fishing setup is seeded and contains the complete token supply',()=>{
 const s=setup(),f=s.fishing!;
 assert.equal(s.robberTileId,'');assert.equal(f.grounds.length,6);
 assert.deepEqual(f.grounds.map(g=>g.number).sort((a,b)=>a-b),[4,5,6,8,9,10]);
 assert.ok(f.grounds.every(g=>g.nodeIds.length===3));
 const tokens=[...f.deck,...f.discard,...Object.values(f.hands).flat()];
 if(!f.bootOwnerId)assert.equal(tokens.filter(n=>n===0).length,1);
 assert.equal(tokens.length+(f.bootOwnerId?1:0),30);
 assert.deepEqual(s.fishing,setup().fishing);
});
test('fish spending validates tokens and transfers resources without revealing token values',()=>{
 let s=setup();s.turnStep='actions';const id=s.players[s.activePlayerIndex]!.id;
 s.fishing!.hands[id]=[1,3,2];
 assert.deepEqual(fishSpendSelection(s.fishing!.hands[id]!,4),[0,1]);
 const before=structuredClone(s);
 assert.equal(dispatch(s,{type:'spendFish',playerId:id,indices:[1,1],action:'takeResource',resource:'wood'}).ok,false);
 assert.deepEqual(s,before);
 const wood=s.players[s.activePlayerIndex]!.resources.wood,bank=s.bank.wood;
 s=run(s,{type:'spendFish',playerId:id,indices:[0,1],action:'takeResource',resource:'wood'});
 assert.deepEqual(s.fishing!.hands[id],[2]);assert.equal(s.bank.wood,bank-1);
 assert.equal(s.players[s.activePlayerIndex]!.resources.wood,wood+1);
 assert.equal(s.events.at(-1)?.type,'FishSpent');assert.equal(s.events.at(-1)?.amount,undefined);
});
test('old boot is passed only to an eligible player and the hand limit excludes it',()=>{
 let s=setup();s.turnStep='actions';const p=s.players[s.activePlayerIndex]!,other=s.players.find(x=>x.id!==p.id)!;
 s.fishing!.bootOwnerId=p.id;p.victoryPoints=3;other.victoryPoints=2;
 assert.equal(dispatch(s,{type:'passBoot',playerId:p.id,toPlayerId:other.id}).ok,false);
 other.victoryPoints=3;s=run(s,{type:'passBoot',playerId:p.id,toPlayerId:other.id});
 assert.equal(s.fishing!.bootOwnerId,other.id);
 const f=s.fishing!;f.hands[p.id]=[1,1,2,2,2,3,3];f.deck=[3];f.discard=[];
 drawFish(f,p.id,1,()=>0);assert.equal(f.hands[p.id]!.length,7);assert.equal(f.replacementTurn[p.id],1);
 const copy=structuredClone(f);drawFish(f,p.id,1,()=>0);assert.deepEqual(f,copy);
});
