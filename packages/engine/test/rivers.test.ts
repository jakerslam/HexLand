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
test('seed 42851 keeps its legal river bridge ID through a save round trip',()=>{
 let state=setup(42851);state.turnStep='actions';
 const player=state.players[state.activePlayerIndex]!;player.resources.brick=3;player.resources.wood=2;
 const connectionId='perimeter:v:-2,-2|v:-4,-2',bridge=legalActions(state).find(action=>action.type==='buildBridge'&&action.connectionId===connectionId);
 assert.ok(bridge,'the authored crossing is legal after normal setup');
 state=run(state,bridge);
 assert.equal(state.roads[connectionId]?.bridge,true);
 const restored=JSON.parse(JSON.stringify(state)) as GameState;
 assert.equal(restored.roads[connectionId]?.connectionId,connectionId);
 assert.equal(restored.roads[connectionId]?.bridge,true);
 assert.equal(legalActions(restored).some(action=>action.type==='buildBridge'&&action.connectionId===connectionId),false);
 assert.equal(dispatch(restored,bridge).ok,false,'a repeated bridge action is rejected after reload');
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
test('player trades transfer river gold atomically and update wealth',()=>{
 let state=setup();state.turnStep='actions';
 const from=state.players[state.activePlayerIndex]!,to=state.players.find(p=>p.id!==from.id)!;
 state.rivers!.gold=Object.fromEntries(state.players.map(p=>[p.id,p.id===from.id?5:0]));
 state.rivers!.supply=95;to.resources.wood=2;
 state=run(state,{type:'offerTrade',playerId:from.id,toPlayerId:to.id,give:{},giveGold:3,receive:{wood:2}});
 state=run(state,{type:'respondTrade',playerId:to.id,response:'accept'});
 assert.equal(state.rivers!.gold[from.id],2);assert.equal(state.rivers!.gold[to.id],3);
 assert.equal(riverWealth(state.rivers!).wealthiest,to.id);
 assert.equal(state.players.find(p=>p.id===from.id)!.resources.wood,from.resources.wood+2);
 assert.equal(state.rivers!.supply+Object.values(state.rivers!.gold).reduce((a,b)=>a+b,0),100);
 const before=structuredClone(state);
 assert.equal(dispatch(state,{type:'offerTrade',playerId:from.id,toPlayerId:to.id,give:{},giveGold:3,receive:{wood:1}}).ok,false);
 assert.deepEqual(state,before);
});
test('gold cannot enter Classic trades or flow in both directions',()=>{
 const classic=createGame({seed:1});classic.phase='playing';classic.turnStep='actions';
 const p=classic.players[classic.activePlayerIndex]!,other=classic.players.find(x=>x.id!==p.id)!;
 assert.equal(dispatch(classic,{type:'offerTrade',playerId:p.id,toPlayerId:other.id,give:{},giveGold:1,receive:{wood:1}}).ok,false);
 const river=setup();river.turnStep='actions';const a=river.players[river.activePlayerIndex]!,b=river.players.find(x=>x.id!==a.id)!;
 assert.equal(dispatch(river,{type:'offerTrade',playerId:a.id,toPlayerId:b.id,give:{},giveGold:1,receive:{},receiveGold:1}).ok,false);
});
