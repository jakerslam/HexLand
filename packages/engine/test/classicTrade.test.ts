import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,type GameState,type GameCommand} from '../src';

function apply(state:GameState,command:GameCommand){
 const result=dispatch(state,command);
 if(!result.ok)throw Error(result.reason);
 return result.state;
}
function fixture(){
 const state=createGame({seed:18});state.phase='playing';state.turnStep='actions';
 state.players[0]!.resources.wood=3;state.bank.wood-=3;
 state.players[1]!.resources.brick=2;state.bank.brick-=2;
 return state;
}
test('domestic trade needs consent and counteroffers do not move goods until accepted',()=>{
 const state=fixture(),offer={type:'offerTrade' as const,playerId:'p1',toPlayerId:'p2',give:{wood:2},receive:{brick:1}};
 const offered=apply(state,offer);
 assert.deepEqual(offered.players,state.players);
 assert.equal(dispatch(offered,{type:'respondTrade',playerId:'p3',response:'accept'}).ok,false);
 assert.equal(dispatch(offered,{type:'endTurn',playerId:'p1'}).ok,false);
 const counter=apply(offered,{type:'counterTrade',playerId:'p2',give:{brick:2},receive:{wood:1}});
 assert.deepEqual(counter.players,state.players);
 const accepted=apply(counter,{type:'respondTrade',playerId:'p1',response:'accept'});
 assert.equal(accepted.players[0]!.resources.wood,2);
 assert.equal(accepted.players[0]!.resources.brick,2);
 assert.equal(accepted.players[1]!.resources.wood,1);
 assert.deepEqual(accepted.bank,state.bank);
});
test('invalid, rejected and stale offers never transfer resources',()=>{
 const state=fixture(),offer={type:'offerTrade' as const,playerId:'p1',toPlayerId:'p2',give:{wood:2},receive:{brick:1}};
 assert.equal(dispatch(state,{...offer,toPlayerId:'p1'}).ok,false);
 assert.equal(dispatch(state,{...offer,receive:{wood:1}}).ok,false);
 assert.equal(dispatch(state,{...offer,give:{wood:4}}).ok,false);
 const offered=apply(state,offer);
 assert.deepEqual(apply(offered,{type:'respondTrade',playerId:'p2',response:'reject'}).players,state.players);
 offered.players[1]!.resources.brick=0;
 const before=structuredClone(offered);
 assert.equal(dispatch(offered,{type:'respondTrade',playerId:'p2',response:'accept'}).ok,false);
 assert.deepEqual(offered,before);
 assert.equal(apply(offered,{type:'cancelTrade',playerId:'p1'}).pendingTrade,undefined);
});
