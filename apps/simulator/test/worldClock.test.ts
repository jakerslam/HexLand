import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,legalActions,currentPlayer,type GameState,type GameCommand} from '@hexlands/engine';
import {worldClockReading} from '@hexlands/world';
function apply(state:GameState,command:GameCommand){
 const result=dispatch(state,command);assert.equal(result.ok,true);
 if(!result.ok)throw Error(result.reason);return result.state;
}
function setup(){
 let state=createGame({seed:42851});
 while(state.phase==='setup'){
  const command=legalActions(state).find(c=>c.type===(state.pendingSetupSettlementNodeId?'buildRoad':'buildSettlement'));
  assert.ok(command);state=apply(state,command);
 }
 return state;
}
test('only accepted completed turns advance the saved world clock',()=>{
 let state=setup();assert.equal(state.worldClock?.elapsedMinutes,0);
 const id=currentPlayer(state).id,invalid=dispatch(state,{type:'endTurn',playerId:id});
 assert.equal(invalid.ok,false);assert.equal(state.worldClock?.elapsedMinutes,0);
 state=apply(state,{type:'rollDice',playerId:id});
 while(state.turnStep!=='actions'){
  const command=legalActions(state).find(c=>c.type==='discardResources'||c.type==='moveRobber');
  assert.ok(command);state=apply(state,command);
 }
 assert.equal(state.worldClock?.elapsedMinutes,0);
 state=apply(state,{type:'endTurn',playerId:id});
 assert.equal(state.worldClock?.elapsedMinutes,60);
 assert.equal(worldClockReading(JSON.parse(JSON.stringify(state.worldClock))).minute,540);
});
