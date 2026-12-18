import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,commandRejectionReason,tradeWagonMoves,tradeEdgeCost,resolveTradeArrival,TRADE_DELIVERY,type GameState,type GameCommand} from '../src/index';
function run(s:GameState,c:GameCommand){const r=dispatch(s,c);assert.ok(r.ok,r.ok?'':r.reason);return r.state;}
function setup(){
 let s=createGame({seed:64,ruleset:'tradersBarbarians',tradersScenario:'tradersTrade'});
 while(s.phase==='setup'){
  const playerId=s.players[s.activePlayerIndex]!.id;
  const c=s.pendingSetupSettlementNodeId
   ?Object.keys(s.world.connections).map(connectionId=>({type:'buildRoad' as const,playerId,connectionId})).find(c=>!commandRejectionReason(s,c))
   :Object.keys(s.world.nodes).map(nodeId=>({type:'buildSettlement' as const,playerId,nodeId})).find(c=>!commandRejectionReason(s,c));
  assert.ok(c);s=run(s,c);
 }
 return s;
}
test('setup places city wagons and gold and restricts commodity paths',()=>{
 const s=setup(),t=s.tradersTrade!;
 assert.equal(t.blockedEdges.length,9);assert.equal(t.interiorEdges.length,12);
 assert.equal(t.goldSupply+Object.values(t.gold).reduce((a,b)=>a+b,0),100);
 for(const p of s.players){const w=t.wagons[p.id]!;assert.equal(s.structures[w.nodeId]?.ownerId,p.id);assert.equal(s.structures[w.nodeId]?.level,2);assert.equal(t.gold[p.id],5);}
 for(const id of t.blockedEdges)assert.equal(tradeEdgeCost(s.world,t,s.roads,'p1',id),undefined);
});
test('movement charges road ownership and validates adjacency atomically',()=>{
 let s=setup();s.turnStep='actions';const playerId=s.players[s.activePlayerIndex]!.id;
 s=run(s,{type:'endTurn',playerId});const t=s.tradersTrade!,w=t.wagons[playerId]!;
 const moves=tradeWagonMoves(s.world,t,s.roads,playerId);assert.ok(moves.length);
 const m=moves[0]!,before=structuredClone(s);
 assert.equal(dispatch(s,{type:'moveTradeWagon',playerId,edgeId:'missing'}).ok,false);assert.deepEqual(s,before);
 const start=w.remaining;s=run(s,{type:'moveTradeWagon',playerId,edgeId:m.edgeId,extend:m.extend});
 assert.equal(s.tradersTrade!.wagons[playerId]!.remaining,start-m.mp);
 assert.equal(s.tradersTrade!.wagons[playerId]!.nodeId,m.nodeId);
});
test('deliveries score once, pay the upgrade rate, and draw from the destination stack',()=>{
 const s=setup(),t=s.tradersTrade!,w=t.wagons.p1!;
 w.cargo='sand';w.level=2;w.nodeId='c:'+t.locations[TRADE_DELIVERY.sand];
 const gold=t.gold.p1!,count=t.stacks.glassworks.length;
 resolveTradeArrival(t,'p1');assert.equal(w.delivered,1);assert.equal(t.gold.p1, gold+3);assert.equal(t.stacks.glassworks.length,count-1);assert.ok(w.cargo);
});
test('upgrades and gold purchases validate costs and survive serialization',()=>{
 let s=setup();s.turnStep='actions';const p=s.players[s.activePlayerIndex]!;
 p.resources.wood=1;p.resources.wool=1;p.resources.ore=1;
 s=run(s,{type:'upgradeTradeWagon',playerId:p.id});assert.equal(s.tradersTrade!.wagons[p.id]!.level,1);
 s=run(s,{type:'tradeGold',playerId:p.id,resource:'wood',buy:true});
 s=run(s,{type:'tradeGold',playerId:p.id,resource:'brick',buy:true});
 assert.equal(dispatch(s,{type:'tradeGold',playerId:p.id,resource:'ore',buy:true}).ok,false);
 assert.deepEqual(JSON.parse(JSON.stringify(s)).tradersTrade,s.tradersTrade);
});
