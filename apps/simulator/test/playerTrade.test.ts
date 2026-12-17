import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,type GameState,type GameCommand} from '@hexlands/engine';
import {evaluateTradeResponse} from '@hexlands/ai';
function apply(state:GameState,command:GameCommand){
 const result=dispatch(state,command);if(!result.ok)throw Error(result.reason);return result.state;
}
function fixture(){
 const state=createGame({seed:42851});state.phase='playing';state.turnStep='actions';
 for(const [id,resource] of [[0,'wood'],[1,'brick']] as const){state.players[id]!.resources[resource]=3;state.bank[resource]-=3;}
 return state;
}
test('player trades require consent and exchange atomically without changing the bank',()=>{
 const initial=fixture(),offered=apply(initial,{type:'offerTrade',playerId:'p1',toPlayerId:'p2',give:{wood:2},receive:{brick:1}});
 assert.deepEqual(offered.players,initial.players);
 assert.equal(dispatch(offered,{type:'respondTrade',playerId:'p3',response:'accept'}).ok,false);
 assert.equal(dispatch(offered,{type:'endTurn',playerId:'p1'}).ok,false);
 const accepted=apply(offered,{type:'respondTrade',playerId:'p2',response:'accept'});
 assert.equal(accepted.players[0]!.resources.wood,1);assert.equal(accepted.players[0]!.resources.brick,1);
 assert.equal(accepted.players[1]!.resources.wood,2);assert.equal(accepted.players[1]!.resources.brick,2);
 assert.deepEqual(accepted.bank,initial.bank);assert.equal(accepted.pendingTrade,undefined);
});
test('invalid offers, rejection and counteroffers preserve resources until acceptance',()=>{
 const initial=fixture();
 assert.equal(dispatch(initial,{type:'offerTrade',playerId:'p1',toPlayerId:'p2',give:{wood:4},receive:{brick:1}}).ok,false);
 assert.equal(dispatch(initial,{type:'offerTrade',playerId:'p1',toPlayerId:'p2',give:{wood:1},receive:{wood:1}}).ok,false);
 const offered=apply(initial,{type:'offerTrade',playerId:'p1',toPlayerId:'p2',give:{wood:2},receive:{brick:1}});
 const rejected=apply(offered,{type:'respondTrade',playerId:'p2',response:'reject'});
 assert.deepEqual(rejected.players,initial.players);
 const counter=apply(offered,{type:'counterTrade',playerId:'p2',give:{brick:2},receive:{wood:1}});
 assert.equal(counter.pendingTrade?.to,'p1');assert.deepEqual(counter.players,initial.players);
 const accepted=apply(counter,{type:'respondTrade',playerId:'p1',response:'accept'});
 assert.equal(accepted.players[0]!.resources.wood,2);assert.equal(accepted.players[0]!.resources.brick,2);
 assert.ok(evaluateTradeResponse(offered));
});
