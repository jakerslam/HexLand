import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,commandRejectionReason,legalActions,riverWealth,type GameState,type GameCommand} from '../src/index';

function run(state:GameState,command:GameCommand){
 const result=dispatch(state,command);assert.ok(result.ok,result.ok?'':result.reason);return result.state;
}
function setup(seed=12){
 let state=createGame({seed,ruleset:'tradersBarbarians'});
 while(state.phase==='setup'){
  const playerId=state.players[state.activePlayerIndex]!.id;
  const action=state.pendingSetupSettlementNodeId
   ?Object.keys(state.world.connections).map(connectionId=>({type:'buildRoad' as const,playerId,connectionId})).find(c=>!commandRejectionReason(state,c))
   :Object.keys(state.world.nodes).map(nodeId=>({type:'buildSettlement' as const,playerId,nodeId})).find(c=>!commandRejectionReason(state,c));
  assert.ok(action);state=run(state,action);
 }
 return state;
}
test('river boards have deterministic connected courses and a shared 2/12 token',()=>{
 for(let seed=1;seed<=30;seed++){
  const state=createGame({seed,ruleset:'tradersBarbarians'}),r=state.rivers!;
  assert.deepEqual(r,createGame({seed,ruleset:'tradersBarbarians'}).rivers);
  assert.equal(r.riverTileIds.length,7);assert.equal(r.bridgeSiteIds.length,5);
  assert.equal(Object.values(state.world.tiles).filter(t=>t.terrainId==='desert').length,2);
  assert.equal(Object.values(state.world.tiles).filter(t=>t.additionalNumbers?.includes(2)&&t.numberToken===12).length,1);
  assert.ok(r.bridgeSiteIds.every(id=>state.world.connections[id]?.adjacentTileIds.length===2));
 }
});
test('crossings reject roads and bridges spend resources and award gold',()=>{
 let state=setup();state.turnStep='actions';const p=state.players[state.activePlayerIndex]!,r=state.rivers!;
 p.resources.wood=3;p.resources.brick=4;
 const bridge=legalActions(state).find(c=>c.type==='buildBridge');assert.ok(bridge&&bridge.type==='buildBridge');
 const before=r.gold[p.id]!;
 assert.ok(commandRejectionReason(state,{type:'buildRoad',playerId:p.id,connectionId:bridge.connectionId}));
 state=run(state,bridge);assert.equal(state.roads[bridge.connectionId]?.bridge,true);
 assert.equal(state.rivers!.gold[p.id],before+3);assert.equal(state.players.find(x=>x.id===p.id)!.resources.brick,2);
 assert.equal(dispatch(state,bridge).ok,false);
});
test('gold purchases are limited and wealth follows current balances',()=>{
 let state=setup();state.turnStep='actions';const id=state.players[state.activePlayerIndex]!.id,r=state.rivers!;
 r.gold=Object.fromEntries(state.players.map(p=>[p.id,p.id===id?6:0]));r.supply=94;
 state=run(state,{type:'riverBuyResource',playerId:id,resource:'wood'});
 state=run(state,{type:'riverBuyResource',playerId:id,resource:'brick'});
 const before=structuredClone(state);
 assert.equal(dispatch(state,{type:'riverBuyResource',playerId:id,resource:'ore'}).ok,false);
 assert.deepEqual(state,before);
 assert.equal(riverWealth(state.rivers!).wealthiest,id);
 assert.equal(state.rivers!.supply+Object.values(state.rivers!.gold).reduce((a,b)=>a+b,0),100);
});
